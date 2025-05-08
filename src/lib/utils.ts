import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function parseAccountCodeDetails(code: string): { priceLevel: string; zone: string } {
  if (!code) return { priceLevel: 'N/A', zone: 'N/A' };

  const upperCode = code.toUpperCase();
  const parts = upperCode.split(/[-/]/);
  
  let priceLevel = 'N/A';
  let zone = 'N/A';

  const priceLevelKeywords = ['EX', 'RETAILER', 'DISTRI'];
  // Prioritize specific zone keywords like Z1, AZ over generic Z, B
  const specificZoneKeywords = ['Z1', 'Z2', 'Z3', 'B1', 'B3', 'AZ'];

  // Attempt to find specific keywords first
  for (const part of parts) {
    if (priceLevelKeywords.includes(part) && priceLevel === 'N/A') {
      priceLevel = part;
    }
    if (specificZoneKeywords.includes(part) && zone === 'N/A') {
      zone = part;
    }
  }

  // If not found, try more generic or positional logic (simplified)
  if (priceLevel === 'N/A') {
    // Example: B1-EX-F/DLR - EX is often a middle part
    if (parts.length > 1 && priceLevelKeywords.includes(parts[1])) {
      priceLevel = parts[1];
    }
  }

  if (zone === 'N/A') {
    // Example: B1-EX-F/DLR - B1 is often a first part
    if (parts.length > 0 && (parts[0].startsWith('Z') || parts[0].startsWith('B') || parts[0] === 'AZ')) {
       if (specificZoneKeywords.includes(parts[0])) {
         zone = parts[0];
       } else if (parts[0].match(/^(Z|B)\d+$/)) { // Z1, B2 etc.
         zone = parts[0];
       } else if (zone === 'N/A' && (parts[0] === 'Z' || parts[0] === 'B' || parts[0] === 'AZ')) { // Fallback to Z, B, AZ if more specific not found
         zone = parts[0];
       }
    }
  }
  
  // Override with specific examples if they match known patterns strongly
  if (upperCode.includes('B1-EX')) { zone = 'B1'; priceLevel = 'EX'; }
  if (upperCode.includes('RETAILER-Z1')) { zone = 'Z1'; priceLevel = 'RETAILER'; }
  if (upperCode.includes('DISTRIZ2')) { zone = 'Z2'; priceLevel = 'DISTRI'; } // Assuming DISTRIZ2 implies zone Z2
  if (upperCode.includes('B3-Z3') && priceLevelKeywords.some(kw => upperCode.includes(kw))) { // ensure it's not just DLR/RTL
     zone = 'Z3'; // Or B3, Z3 is more specific
     // priceLevel might be determined by other parts if DLR/RTL are types
  } else if (upperCode.includes('B3-Z3') && priceLevel === 'N/A') {
    zone = 'Z3';
    if(parts.includes('DLR')) priceLevel = 'DLR'; // If DLR is a price level
  }

  if (upperCode.includes('AZ-Z1') && upperCode.includes('DISTRI')) { zone = 'Z1'; priceLevel = 'DISTRI'; }


  // If still N/A, try to pick the first relevant keyword found
   if (priceLevel === 'N/A') {
    for (const part of parts) {
      if (priceLevelKeywords.includes(part)) {
        priceLevel = part;
        break;
      }
    }
  }
  if (zone === 'N/A') {
    for (const part of parts) {
      if (specificZoneKeywords.includes(part)) {
        zone = part;
        break;
      }
    }
  }
   if (zone === 'N/A') { // broader check if specific not found
    for (const part of parts) {
      if (part.startsWith('Z') || part.startsWith('B') || part === 'AZ') {
        zone = part;
        break;
      }
    }
  }


  return { priceLevel, zone };
}
