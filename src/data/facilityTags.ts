import { FacilityTagInfo } from '../types';

export const CAMPUS_FACILITY_TAGS: FacilityTagInfo[] = [
  {
    tagId: 'FAC-ENG-B204-FN01',
    assetName: 'Ceiling Fan #4 (Havells 1200mm Heavy-Duty)',
    building: 'Block A (Engineering & Tech)',
    room: 'Room 204, 2nd Floor Corridor',
    category: 'Electrical',
    defaultUrgency: 'high',
    descriptionHint: 'Ceiling fan motor stalled, emitting humming electrical noise with burning smell.',
    serialNumber: 'HVL-2024-FN-8841',
    lastServiced: '12 Jan 2026',
  },
  {
    tagId: 'FAC-ENG-B204-AC02',
    assetName: 'Split Air Conditioner 2.0 Ton (Daikin Inverter)',
    building: 'Block A (Engineering & Tech)',
    room: 'Room 204, 2nd Floor Corridor',
    category: 'Electrical',
    defaultUrgency: 'high',
    descriptionHint: 'AC unit blowing ambient/warm air, compressor tripping circuit breaker intermittently.',
    serialNumber: 'DKN-AC-2023-904',
    lastServiced: '04 Feb 2026',
  },
  {
    tagId: 'FAC-ENG-101-PR01',
    assetName: 'Overhead Laser Projector (Epson PowerLite 4K)',
    building: 'Block A (Engineering & Tech)',
    room: 'Room 101 Lecture Hall',
    category: 'Classroom',
    defaultUrgency: 'medium',
    descriptionHint: 'Projector HDMI source flickering and lamp warning LED blinking red.',
    serialNumber: 'EPS-PL-2025-441',
    lastServiced: '28 Nov 2025',
  },
  {
    tagId: 'FAC-SCI-LAB2-FH01',
    assetName: 'Chemical Fume Exhaust Hood #2 (Esco Frontier)',
    building: 'Science Block (Block B)',
    room: 'Organic Chemistry Lab 2',
    category: 'Laboratory',
    defaultUrgency: 'critical',
    descriptionHint: 'Exhaust airflow damper failure, chemical vapor containment alarm sounding.',
    serialNumber: 'ESCO-FH-8921-X',
    lastServiced: '15 Dec 2025',
  },
  {
    tagId: 'FAC-SCI-302-WF01',
    assetName: 'Cisco Catalyst 9120 Wi-Fi 6 Access Point',
    building: 'Science Block (Block B)',
    room: '3rd Floor Study Alcove',
    category: 'Wi-Fi / Network',
    defaultUrgency: 'medium',
    descriptionHint: 'Campus Wi-Fi AP dropping active client handshakes with packet loss.',
    serialNumber: 'CSCO-AP9120-221',
    lastServiced: '10 Jan 2026',
  },
  {
    tagId: 'FAC-HST-B12-WP01',
    assetName: 'Commercial RO Water Purifier & Chiller (Kent Elite)',
    building: 'Hostel Block B (Boys)',
    room: 'Ground Floor Dining & Water Station',
    category: 'Water & Plumb',
    defaultUrgency: 'high',
    descriptionHint: 'Bottom drainage valve cracked, continuous water pooling across corridor floor.',
    serialNumber: 'KNT-RO-2024-551',
    lastServiced: '02 Mar 2026',
  },
  {
    tagId: 'FAC-HST-G04-SH02',
    assetName: 'Hot Water Geyser & Plumbing Mixer (Racold 25L)',
    building: 'Hostel Block G (Girls)',
    room: 'Wing 1 Common Restroom 2nd Floor',
    category: 'Water & Plumb',
    defaultUrgency: 'high',
    descriptionHint: 'Pressure relief valve dripping constantly and heating element unresponsive.',
    serialNumber: 'RCD-GY-2023-718',
    lastServiced: '19 Jan 2026',
  },
  {
    tagId: 'FAC-LIB-GF-LT01',
    assetName: 'Central Reading Hall LED Panel Matrix',
    building: 'Central Library Complex',
    room: 'Ground Floor Reference Section',
    category: 'Electrical',
    defaultUrgency: 'low',
    descriptionHint: 'Three overhead LED fixture tubes buzzing and flickering above study carrels.',
    serialNumber: 'PHIL-LED-PANEL-33',
    lastServiced: '18 Nov 2025',
  },
  {
    tagId: 'FAC-CAF-KT-EX01',
    assetName: 'Kitchen Industrial Exhaust Blower System',
    building: 'Student Center & Cafeteria',
    room: 'Main Cafeteria Kitchen',
    category: 'Electrical',
    defaultUrgency: 'high',
    descriptionHint: 'Exhaust fan belt slipping with loud squealing and kitchen smoke backup.',
    serialNumber: 'IND-EX-2022-901',
    lastServiced: '08 Feb 2026',
  },
];

/**
 * Parses any scanned QR code payload and matches with registered campus facility tags
 * or derives facility information from raw text.
 */
export function parseFacilityQrCode(scannedContent: string): FacilityTagInfo {
  const trimmed = scannedContent.trim();

  // 1. Try parsing JSON
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && (parsed.facilityId || parsed.tagId)) {
      const tagId = parsed.facilityId || parsed.tagId;
      const existing = CAMPUS_FACILITY_TAGS.find(
        (t) => t.tagId.toLowerCase() === tagId.toLowerCase()
      );
      if (existing) {
        return {
          ...existing,
          ...parsed,
          tagId: existing.tagId,
        };
      }
      return {
        tagId,
        assetName: parsed.assetName || `Equipment (${tagId})`,
        building: parsed.building || 'Block A (Engineering & Tech)',
        room: parsed.room || 'Room 204, 2nd Floor Corridor',
        category: parsed.category || 'Electrical',
        defaultUrgency: parsed.defaultUrgency || 'medium',
        descriptionHint: parsed.descriptionHint || `Issue reported with ${parsed.assetName || tagId}`,
        serialNumber: parsed.serialNumber,
      };
    }
  } catch {
    // Not valid JSON, continue with text/URL parsing
  }

  // 2. Try URL parsing: e.g. https://smartcampus.edu/facility/FAC-ENG-B204-FN01 or ?tag=...
  let extractedId = trimmed;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const url = new URL(trimmed);
      const tagParam = url.searchParams.get('tag') || url.searchParams.get('id') || url.searchParams.get('facility');
      if (tagParam) {
        extractedId = tagParam;
      } else {
        const pathSegments = url.pathname.split('/').filter(Boolean);
        if (pathSegments.length > 0) {
          extractedId = pathSegments[pathSegments.length - 1];
        }
      }
    } catch {
      // URL parsing fallback
    }
  }

  // 3. Remove URI scheme prefixes like "tag:", "facility:", "smartcampus://"
  extractedId = extractedId.replace(/^(smartcampus:\/\/|tag:|facility:)/i, '').trim();

  // 4. Check against known facility tags
  const matched = CAMPUS_FACILITY_TAGS.find(
    (t) =>
      t.tagId.toLowerCase() === extractedId.toLowerCase() ||
      trimmed.toLowerCase().includes(t.tagId.toLowerCase())
  );
  if (matched) {
    return matched;
  }

  // 5. Intelligent Fallback for arbitrary facility tag formats
  // E.g., "FAC-SCI-101-FAN" or "LAB-CHEM-03" or arbitrary QR string
  const cleanTagId = extractedId.toUpperCase().replace(/\s+/g, '-').slice(0, 24);
  let guessedBuilding = 'Block A (Engineering & Tech)';
  let guessedCategory: FacilityTagInfo['category'] = 'Electrical';
  let guessedRoom = 'Campus Facility Area';

  const lower = cleanTagId.toLowerCase();
  if (lower.includes('sci') || lower.includes('chem') || lower.includes('bio') || lower.includes('phy')) {
    guessedBuilding = 'Science Block (Block B)';
  } else if (lower.includes('hst') || lower.includes('hostel')) {
    guessedBuilding = lower.includes('girl') || lower.includes('-g') ? 'Hostel Block G (Girls)' : 'Hostel Block B (Boys)';
  } else if (lower.includes('lib')) {
    guessedBuilding = 'Central Library Complex';
  } else if (lower.includes('caf') || lower.includes('mess')) {
    guessedBuilding = 'Student Center & Cafeteria';
  }

  if (lower.includes('fan') || lower.includes('ac') || lower.includes('light') || lower.includes('elec') || lower.includes('pwr')) {
    guessedCategory = 'Electrical';
  } else if (lower.includes('wifi') || lower.includes('net') || lower.includes('lan') || lower.includes('router') || lower.includes('ap')) {
    guessedCategory = 'Wi-Fi / Network';
  } else if (lower.includes('plumb') || lower.includes('water') || lower.includes('ro') || lower.includes('tap') || lower.includes('leak')) {
    guessedCategory = 'Water & Plumb';
  } else if (lower.includes('lab') || lower.includes('hood') || lower.includes('micro')) {
    guessedCategory = 'Laboratory';
  } else if (lower.includes('proj') || lower.includes('desk') || lower.includes('board') || lower.includes('class')) {
    guessedCategory = 'Classroom';
  }

  return {
    tagId: cleanTagId || 'FAC-TAG-SCAN',
    assetName: `Campus Asset [${cleanTagId || 'Facility Tag'}]`,
    building: guessedBuilding,
    room: guessedRoom,
    category: guessedCategory,
    defaultUrgency: 'medium',
    descriptionHint: `Maintenance issue reported with asset tag ${cleanTagId}.`,
  };
}
