export function formatWardName(name: string): string {
  if (!name) return "";
  
  const uppercaseAcronyms = [
    "ICU",
    "PICU",
    "IGD",
    "NICU",
    "HICU",
    "VIP",
    "OBS",
    "HCU",
    "TT",
    "VVIP"
  ];
  
  return name
    .split(/(\s+|\/)/) // Split by whitespace or forward slash to keep dividers
    .map(part => {
      // If it is whitespace or separator, return as-is
      if (/^[\s\/]+$/.test(part)) return part;
      
      const cleanPart = part.replace(/[^a-zA-Z0-9]/g, "");
      const upperClean = cleanPart.toUpperCase();
      
      if (uppercaseAcronyms.includes(upperClean)) {
        // Keep acronym fully uppercase, but preserve characters around it (like HCU 2 TT)
        return part.toUpperCase();
      }
      
      // Title Case: Capitalize first letter, lowercase the rest
      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    })
    .join("");
}
