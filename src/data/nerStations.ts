import type {
  DataScenario,
  EarlyWarningAlert,
  LiveWeatherRecord,
  MonitoredStation,
  NerState,
  RiskFactorContribution,
  RiskLevel,
  StationStaticProfile,
  WarningColor,
} from '../types';

export const NER_STATES: NerState[] = [
  'Arunachal Pradesh',
  'Assam',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Sikkim',
  'Tripura',
];

export const SOIL_TYPES = [
  'Weathered Shale & Colluvium',
  'Fractured Phyllite & Schistose Debris',
  'Clayey Residual Laterite',
  'Bedded Siltstone & Silty Clay',
  'Friable Sandstone & Sandy Loam',
  'Limestone Karst & Sandstone Talus',
];

export const GEOLOGICAL_CONDITIONS = [
  'Main Central Thrust / Fractured Himalayan Schist & Phyllite',
  'Disang–Barail Fold-Thrust Zone (Sheared Splintery Shale)',
  'Surma / Bhuban Group Bedded Siltstone & Dip-Slope Shale',
  'Siwalik / Tipam Weakly Consolidated Sandstone & Mudstone',
  'Shillong Plateau Steep Sandstone-Limestone Escarpment',
  'Precambrian Gneissic Complex with Deep Saprolite Weathering',
];

/**
 * 16 landslide-prone monitoring corridors covering all 8 states of Northeast India (NER).
 * Geographic coordinates, geological formations, and highway/settlement exposure represent
 * documented NER hill corridors. Subsurface displacement figures are strictly demonstration baselines.
 */
export const NER_STATION_PROFILES: StationStaticProfile[] = [
  {
    id: 'ar-sela',
    name: 'Bhalukpong–Tawang Corridor (Dirang Sector)',
    corridor: 'NH-13 Trans-Arunachal',
    district: 'West Kameng',
    state: 'Arunachal Pradesh',
    lat: 27.358,
    lng: 92.241,
    elevationM: 1620,
    slopeAngleDeg: 39,
    soilType: 'Fractured Phyllite & Schistose Debris',
    geologicalCondition: 'Main Central Thrust / Fractured Himalayan Schist & Phyllite',
    lithologyCode: 'Lesser Himalayan Bomdila Gneiss / Phyllite',
    affectedVillages: ['Dirang Basti', 'Senge', 'Rama Camp'],
    affectedRoads: ['NH-13 (Balipara–Charduar–Tawang Road)'],
    criticalInfrastructure: ['Dirang Mini Hydel Conduit', 'BRO Transit Camp', '132 kV Transmission Spur'],
    hazardRadiusM: 6500,
    baseSimulatedDisplacementMm: 4.2,
    geologicalSusceptibility: 0.84,
  },
  {
    id: 'ar-itanagar',
    name: 'Itanagar–Karsingsa Slope (NH-415)',
    corridor: 'NH-415 Capital Link',
    district: 'Papum Pare',
    state: 'Arunachal Pradesh',
    lat: 27.106,
    lng: 93.742,
    elevationM: 340,
    slopeAngleDeg: 33,
    soilType: 'Friable Sandstone & Sandy Loam',
    geologicalCondition: 'Siwalik / Tipam Weakly Consolidated Sandstone & Mudstone',
    lithologyCode: 'Upper Siwalik Unconsolidated Conglomerate',
    affectedVillages: ['Karsingsa', 'Banderdewa', 'Naharlagun Sector-E'],
    affectedRoads: ['NH-415 (Itanagar–Banderdewa Four-Lane)'],
    criticalInfrastructure: ['Karsingsa Culvert Crossing', 'Regional Water Supply Main'],
    hazardRadiusM: 5000,
    baseSimulatedDisplacementMm: 3.1,
    geologicalSusceptibility: 0.74,
  },
  {
    id: 'as-haflong',
    name: 'Haflong–Jatinga Hill Section',
    corridor: 'NH-27 & Lumding–Badarpur BG Rail',
    district: 'Dima Hasao',
    state: 'Assam',
    lat: 25.166,
    lng: 93.019,
    elevationM: 680,
    slopeAngleDeg: 36,
    soilType: 'Weathered Shale & Colluvium',
    geologicalCondition: 'Disang–Barail Fold-Thrust Zone (Sheared Splintery Shale)',
    lithologyCode: 'Disang–Barail Faulted Shale',
    affectedVillages: ['Jatinga', 'Retzawl', 'New Haflong Lower Ward'],
    affectedRoads: ['NH-27 (East–West Corridor)', 'Lumding–Silchar Broad Gauge Railway'],
    criticalInfrastructure: ['New Haflong Railway Approaches', 'District Civil Hospital Link'],
    hazardRadiusM: 6000,
    baseSimulatedDisplacementMm: 4.8,
    geologicalSusceptibility: 0.86,
  },
  {
    id: 'as-sonapur',
    name: 'Sonapur–Khetri Escarpment (NH-6)',
    corridor: 'NH-6 Guwahati–Shillong Approach',
    district: 'Kamrup Metropolitan',
    state: 'Assam',
    lat: 26.115,
    lng: 91.976,
    elevationM: 215,
    slopeAngleDeg: 29,
    soilType: 'Clayey Residual Laterite',
    geologicalCondition: 'Precambrian Gneissic Complex with Deep Saprolite Weathering',
    lithologyCode: 'Assam–Meghalaya Gneissic Saprolite',
    affectedVillages: ['Sonapur', 'Tepesia', 'Khetri'],
    affectedRoads: ['NH-27 / NH-6 Eastern Arterial'],
    criticalInfrastructure: ['Sonapur Toll & Substation Feeder'],
    hazardRadiusM: 4500,
    baseSimulatedDisplacementMm: 2.0,
    geologicalSusceptibility: 0.58,
  },
  {
    id: 'mn-noney',
    name: 'Tupul–Noney Valley Slope (NH-37)',
    corridor: 'NH-37 & Jiribam–Imphal Rail Line',
    district: 'Noney',
    state: 'Manipur',
    lat: 24.847,
    lng: 93.622,
    elevationM: 760,
    slopeAngleDeg: 40,
    soilType: 'Weathered Shale & Colluvium',
    geologicalCondition: 'Disang–Barail Fold-Thrust Zone (Sheared Splintery Shale)',
    lithologyCode: 'Upper Disang Splintery Shale',
    affectedVillages: ['Marangching', 'Tupul', 'Noney Bazaar'],
    affectedRoads: ['NH-37 (Imphal–Jiribam Highway)', 'Tupul Railway Yard Approach'],
    criticalInfrastructure: ['Ijei River Valley Bridge Piers', 'Tupul Railway Tunnel Portal'],
    hazardRadiusM: 6500,
    baseSimulatedDisplacementMm: 5.4,
    geologicalSusceptibility: 0.9,
  },
  {
    id: 'mn-mao',
    name: 'Maram–Mao Gate Corridor (NH-2)',
    corridor: 'NH-2 Imphal–Dimapur Lifeline',
    district: 'Senapati',
    state: 'Manipur',
    lat: 25.498,
    lng: 94.127,
    elevationM: 1710,
    slopeAngleDeg: 35,
    soilType: 'Weathered Shale & Colluvium',
    geologicalCondition: 'Disang–Barail Fold-Thrust Zone (Sheared Splintery Shale)',
    lithologyCode: 'Barail–Disang Transition Shale',
    affectedVillages: ['Mao Gate', 'Tadubi', 'Makhan'],
    affectedRoads: ['NH-2 (Interstate Freight Lifeline)'],
    criticalInfrastructure: ['Mao Border Checkpost', 'Interstate Optical Fiber Trunk'],
    hazardRadiusM: 5500,
    baseSimulatedDisplacementMm: 3.4,
    geologicalSusceptibility: 0.78,
  },
  {
    id: 'ml-sohra',
    name: 'Mawsynram–Sohra (Cherrapunji) Escarpment',
    corridor: 'SH-5 Southern Plateau Edge',
    district: 'East Khasi Hills',
    state: 'Meghalaya',
    lat: 25.276,
    lng: 91.732,
    elevationM: 1410,
    slopeAngleDeg: 38,
    soilType: 'Limestone Karst & Sandstone Talus',
    geologicalCondition: 'Shillong Plateau Steep Sandstone-Limestone Escarpment',
    lithologyCode: 'Mahadek & Cherra Sandstone over Sylhet Limestone',
    affectedVillages: ['Mawsynram', 'Laitkynsew', 'Nongriat', 'Sohra Lower'],
    affectedRoads: ['SH-5 (Shillong–Sohra Road)', 'Mawsynram–Shella Link'],
    criticalInfrastructure: ['Sohra Drinking Water Reservoir', '132 kV Mawlai–Sohra Line'],
    hazardRadiusM: 6500,
    baseSimulatedDisplacementMm: 4.1,
    geologicalSusceptibility: 0.85,
  },
  {
    id: 'ml-sonapyrdi',
    name: 'Sonapyrdi–Lumshnong Cut (NH-6)',
    corridor: 'NH-6 Jaintia–Barak Valley Highway',
    district: 'East Jaintia Hills',
    state: 'Meghalaya',
    lat: 25.174,
    lng: 92.378,
    elevationM: 510,
    slopeAngleDeg: 35,
    soilType: 'Bedded Siltstone & Silty Clay',
    geologicalCondition: 'Shillong Plateau Steep Sandstone-Limestone Escarpment',
    lithologyCode: 'Kopili Shale & Jointed Sandstone',
    affectedVillages: ['Sonapur', 'Lumshnong', 'Umkiang'],
    affectedRoads: ['NH-6 (Shillong–Silchar Highway)'],
    criticalInfrastructure: ['Sonapyrdi Tunnel Portal', 'Lubha River Bridge'],
    hazardRadiusM: 5500,
    baseSimulatedDisplacementMm: 4.5,
    geologicalSusceptibility: 0.83,
  },
  {
    id: 'mz-aizawl',
    name: 'Aizawl–Melthum–Hlimen Ridge',
    corridor: 'NH-54 & Sairang Approach',
    district: 'Aizawl',
    state: 'Mizoram',
    lat: 23.694,
    lng: 92.718,
    elevationM: 1090,
    slopeAngleDeg: 42,
    soilType: 'Bedded Siltstone & Silty Clay',
    geologicalCondition: 'Surma / Bhuban Group Bedded Siltstone & Dip-Slope Shale',
    lithologyCode: 'Middle Bhuban Dip-Slope Siltstone',
    affectedVillages: ['Melthum', 'Hlimen', 'Falkawn', 'Sairang'],
    affectedRoads: ['NH-54 (Aizawl–Lunglei Highway)', 'Aizawl–Sairang Rail Feeder'],
    criticalInfrastructure: ['Aizawl Southern Water Pumping Main', 'Zoram Medical College Access'],
    hazardRadiusM: 6000,
    baseSimulatedDisplacementMm: 5.1,
    geologicalSusceptibility: 0.89,
  },
  {
    id: 'mz-lunglei',
    name: 'Lunglei–Hnahthial Ridge (NH-302)',
    corridor: 'NH-54 / NH-302 Southern Spine',
    district: 'Lunglei',
    state: 'Mizoram',
    lat: 22.888,
    lng: 92.735,
    elevationM: 1180,
    slopeAngleDeg: 35,
    soilType: 'Bedded Siltstone & Silty Clay',
    geologicalCondition: 'Surma / Bhuban Group Bedded Siltstone & Dip-Slope Shale',
    lithologyCode: 'Upper Bhuban Sandstone–Shale Intercalations',
    affectedVillages: ['Theiriat', 'Serkawn', 'Hnahthial'],
    affectedRoads: ['NH-302', 'NH-54 Southern Sector'],
    criticalInfrastructure: ['Lunglei District Grid Substation', 'Civil Supply Depot'],
    hazardRadiusM: 5500,
    baseSimulatedDisplacementMm: 3.3,
    geologicalSusceptibility: 0.76,
  },
  {
    id: 'nl-pherima',
    name: 'Pagla Pahar–Pherima Sector (NH-29)',
    corridor: 'NH-29 Dimapur–Kohima Four-Lane',
    district: 'Chümoukedima / Kohima',
    state: 'Nagaland',
    lat: 25.758,
    lng: 93.963,
    elevationM: 840,
    slopeAngleDeg: 38,
    soilType: 'Weathered Shale & Colluvium',
    geologicalCondition: 'Disang–Barail Fold-Thrust Zone (Sheared Splintery Shale)',
    lithologyCode: 'Disang–Barail Thrust Sheared Shale',
    affectedVillages: ['Pherima', 'Piphema', 'Tsiepama'],
    affectedRoads: ['NH-29 (Dimapur–Kohima–Imphal Lifeline)'],
    criticalInfrastructure: ['Pherima Retaining Viaduct', 'Interstate Fuel & Cargo Corridor'],
    hazardRadiusM: 6000,
    baseSimulatedDisplacementMm: 4.9,
    geologicalSusceptibility: 0.88,
  },
  {
    id: 'nl-mokokchung',
    name: 'Mokokchung–Chuchuyimlang Spur (NH-202)',
    corridor: 'NH-202 Central Nagaland Link',
    district: 'Mokokchung',
    state: 'Nagaland',
    lat: 26.322,
    lng: 94.518,
    elevationM: 1320,
    slopeAngleDeg: 32,
    soilType: 'Friable Sandstone & Sandy Loam',
    geologicalCondition: 'Disang–Barail Fold-Thrust Zone (Sheared Splintery Shale)',
    lithologyCode: 'Barail Micaceous Sandstone & Claystone',
    affectedVillages: ['Ungma', 'Chuchuyimlang', 'Longkhum'],
    affectedRoads: ['NH-202', 'NH-2 Northern Spur'],
    criticalInfrastructure: ['Mokokchung Town Water Pipeline'],
    hazardRadiusM: 5000,
    baseSimulatedDisplacementMm: 2.8,
    geologicalSusceptibility: 0.7,
  },
  {
    id: 'sk-mangan',
    name: 'Mangan–Chungthang Teesta Valley',
    corridor: 'North Sikkim Highway (NH-310A)',
    district: 'Mangan',
    state: 'Sikkim',
    lat: 27.516,
    lng: 88.545,
    elevationM: 1380,
    slopeAngleDeg: 43,
    soilType: 'Fractured Phyllite & Schistose Debris',
    geologicalCondition: 'Main Central Thrust / Fractured Himalayan Schist & Phyllite',
    lithologyCode: 'Daling Phyllite & Darjeeling Gneiss Talus',
    affectedVillages: ['Mangan', 'Toong', 'Naga', 'Sankalang'],
    affectedRoads: ['North Sikkim Highway (Mangan–Chungthang)', 'Dzongu Connector'],
    criticalInfrastructure: ['Teesta Basin Hydropower Intake', 'Sankalang Bailey Bridge'],
    hazardRadiusM: 7000,
    baseSimulatedDisplacementMm: 5.8,
    geologicalSusceptibility: 0.93,
  },
  {
    id: 'sk-singtam',
    name: 'Singtam–Rangpo Teesta Gorge (NH-10)',
    corridor: 'NH-10 Siliguri–Gangtok Lifeline',
    district: 'Gangtok / Pakyong',
    state: 'Sikkim',
    lat: 27.234,
    lng: 88.498,
    elevationM: 445,
    slopeAngleDeg: 40,
    soilType: 'Fractured Phyllite & Schistose Debris',
    geologicalCondition: 'Main Central Thrust / Fractured Himalayan Schist & Phyllite',
    lithologyCode: 'Daling Group Chlorite Phyllite',
    affectedVillages: ['Singtam', 'Bardang', '20th Mile'],
    affectedRoads: ['NH-10 (Primary Sikkim–West Bengal Highway)'],
    criticalInfrastructure: ['Singtam Bridge', 'NH-10 Retaining Embankment'],
    hazardRadiusM: 6000,
    baseSimulatedDisplacementMm: 4.6,
    geologicalSusceptibility: 0.87,
  },
  {
    id: 'tr-atharamura',
    name: 'Atharamura Hill Range (NH-8)',
    corridor: 'NH-8 Agartala–Churaibari Highway',
    district: 'Khowai / Dhalai',
    state: 'Tripura',
    lat: 23.829,
    lng: 91.648,
    elevationM: 295,
    slopeAngleDeg: 27,
    soilType: 'Friable Sandstone & Sandy Loam',
    geologicalCondition: 'Siwalik / Tipam Weakly Consolidated Sandstone & Mudstone',
    lithologyCode: 'Tipam Unconsolidated Ferruginous Sandstone',
    affectedVillages: ['Teliamura', 'Chakmaghat', 'Mungiakami'],
    affectedRoads: ['NH-8 (Tripura State Lifeline)', 'Lumding–Agartala Rail Tunnel Approach'],
    criticalInfrastructure: ['Atharamura Rail Tunnel Approaches', '132 kV Agartala–Ambassa Line'],
    hazardRadiusM: 5000,
    baseSimulatedDisplacementMm: 2.2,
    geologicalSusceptibility: 0.62,
  },
  {
    id: 'tr-jampui',
    name: 'Jampui Hills Ridge (Vanghmun Sector)',
    corridor: 'SH-15 Kanchanpur–Jampui Road',
    district: 'North Tripura',
    state: 'Tripura',
    lat: 23.972,
    lng: 92.274,
    elevationM: 810,
    slopeAngleDeg: 31,
    soilType: 'Bedded Siltstone & Silty Clay',
    geologicalCondition: 'Surma / Bhuban Group Bedded Siltstone & Dip-Slope Shale',
    lithologyCode: 'Bokabil Siltstone & Clayey Shale',
    affectedVillages: ['Vanghmun', 'Behliangchhip', 'Phuldungsei'],
    affectedRoads: ['SH-15 (Jampui Hill Ridge Road)'],
    criticalInfrastructure: ['Vanghmun Telecom Relay', 'Ridge Water Storage Tank'],
    hazardRadiusM: 5000,
    baseSimulatedDisplacementMm: 2.6,
    geologicalSusceptibility: 0.68,
  },
];

export function classifyRisk(score: number): { riskLevel: RiskLevel; warningColor: WarningColor } {
  if (score >= 78) return { riskLevel: 'Critical', warningColor: 'RED' };
  if (score >= 56) return { riskLevel: 'High', warningColor: 'ORANGE' };
  if (score >= 34) return { riskLevel: 'Moderate', warningColor: 'YELLOW' };
  return { riskLevel: 'Low', warningColor: 'GREEN' };
}

export interface SusceptibilityParams {
  rainfallIntensityMmHr: number;
  cumulative7dRainMm: number;
  soilMoisturePct: number;
  groundDisplacementMm: number;
  slopeAngleDeg: number;
  soilType: string;
  temperatureC: number;
  geologicalCondition: string;
}

/**
 * Transparent deterministic geotechnical susceptibility scoring model (0–100).
 * Combines antecedent rainfall thresholds (I-D threshold proxy), surface soil saturation,
 * inclinometer displacement, slope geometry, and lithological weakness.
 */
export function computeDeterministicRisk(params: SusceptibilityParams): {
  riskScore: number;
  riskLevel: RiskLevel;
  warningColor: WarningColor;
  contributingFactors: RiskFactorContribution[];
  precautionaryRecommendations: string[];
} {
  // 1. Rainfall intensity contribution (0-22 pts): intense cloudburst >= 25 mm/hr saturates slope rapidly
  const rainIntensityNorm = Math.min(1, params.rainfallIntensityMmHr / 30);
  const rainIntensityPts = rainIntensityNorm * 22;

  // 2. 7-day cumulative antecedent rainfall (0-22 pts): >= 220 mm over 7 days drives deep pore pressure
  const cumulativeNorm = Math.min(1, params.cumulative7dRainMm / 240);
  const cumulativePts = cumulativeNorm * 22;

  // 3. Soil moisture saturation (0-18 pts): > 45% VWC approaches saturation in silty/shale colluvium
  const moistureNorm = Math.max(0, Math.min(1, (params.soilMoisturePct - 18) / 48));
  const moisturePts = moistureNorm * 18;

  // 4. Ground displacement (0-20 pts): > 12 mm indicates active creep or shear plane mobilization
  const displacementNorm = Math.min(1, params.groundDisplacementMm / 18);
  const displacementPts = displacementNorm * 20;

  // 5. Slope geometry (0-10 pts): critical threshold typically >= 30°
  const slopeNorm = Math.max(0, Math.min(1, (params.slopeAngleDeg - 15) / 32));
  const slopePts = slopeNorm * 10;

  // 6. Lithology & Soil weakness (0-8 pts)
  let geoWeakness = 0.6;
  const geoLower = `${params.geologicalCondition} ${params.soilType}`.toLowerCase();
  if (geoLower.includes('thrust') || geoLower.includes('phyllite') || geoLower.includes('splintery shale')) {
    geoWeakness = 0.95;
  } else if (geoLower.includes('dip-slope') || geoLower.includes('karst') || geoLower.includes('siltstone')) {
    geoWeakness = 0.82;
  } else if (geoLower.includes('siwalik') || geoLower.includes('sandstone')) {
    geoWeakness = 0.72;
  }
  const geoPts = geoWeakness * 8;

  // Thermal/freeze-thaw or convective stress micro-adjustment (±1 pt)
  const thermalAdj = params.temperatureC < 3 ? 1.5 : params.temperatureC > 33 ? 0.5 : 0;

  const rawScore = rainIntensityPts + cumulativePts + moisturePts + displacementPts + slopePts + geoPts + thermalAdj;
  const riskScore = Math.max(4, Math.min(99, Math.round(rawScore)));
  const { riskLevel, warningColor } = classifyRisk(riskScore);

  const totalWeight = Math.max(1, rainIntensityPts + cumulativePts + moisturePts + displacementPts + slopePts + geoPts);

  const rawFactors: Array<{
    factor: string;
    pts: number;
    explanation: string;
  }> = [
    {
      factor: 'Antecedent 7-Day Rainfall',
      pts: cumulativePts,
      explanation: `${params.cumulative7dRainMm.toFixed(1)} mm accumulated over 7 days, governing subsurface pore-water pressure buildup.`,
    },
    {
      factor: 'Active Rainfall Intensity',
      pts: rainIntensityPts,
      explanation: `${params.rainfallIntensityMmHr.toFixed(1)} mm/hr current rainfall rate influencing surface runoff and shallow infiltration.`,
    },
    {
      factor: 'Ground Displacement',
      pts: displacementPts,
      explanation: `${params.groundDisplacementMm.toFixed(1)} mm cumulative inclinometer movement indicating slope creep / shear strain.`,
    },
    {
      factor: 'Soil Moisture Saturation',
      pts: moisturePts,
      explanation: `${params.soilMoisturePct.toFixed(0)}% volumetric moisture reducing effective shear strength in ${params.soilType.toLowerCase()}.`,
    },
    {
      factor: 'Slope Gradient & Lithology',
      pts: slopePts + geoPts,
      explanation: `${params.slopeAngleDeg}° hillslope angle across ${params.geologicalCondition.split('/')[0].trim()}.`,
    },
  ];

  const contributingFactors: RiskFactorContribution[] = rawFactors
    .sort((a, b) => b.pts - a.pts)
    .map((item) => {
      const weightPercent = Math.round((item.pts / totalWeight) * 100);
      const impact: 'High' | 'Medium' | 'Low' =
        weightPercent >= 26 || item.pts >= 14 ? 'High' : weightPercent >= 16 || item.pts >= 7 ? 'Medium' : 'Low';
      return {
        factor: item.factor,
        impact,
        weightPercent,
        explanation: item.explanation,
      };
    });

  const precautionaryRecommendations = buildRecommendations(warningColor, params);

  return {
    riskScore,
    riskLevel,
    warningColor,
    contributingFactors,
    precautionaryRecommendations,
  };
}

function buildRecommendations(warningColor: WarningColor, params: SusceptibilityParams): string[] {
  if (warningColor === 'RED') {
    return [
      'Activate immediate District Disaster Management Authority (DDMA) evacuation protocol for toe-slope settlements.',
      'Suspend non-essential highway and rail traffic through the active slide corridor; station earth-moving clearance crews outside the runout zone.',
      'Broadcast community sirens and SMS advisories; move vulnerable households to designated elevated relief shelters.',
      'Maintain continuous visual and geotechnical watch for tension cracks, muddy spring discharge, and culvert blockages.',
    ];
  }
  if (warningColor === 'ORANGE') {
    return [
      'Place DDMA response teams, PWD/BRO road clearance units, and local Village Disaster Management Committees on high standby.',
      'Restrict night-time heavy vehicle transit on vulnerable hill-cut stretches and deploy traffic spotters at chronic slide points.',
      'Clear hillside catch-water drains and culverts immediately to prevent surface ponding and rapid pore-pressure rise.',
      'Alert residents below steep embankments to prepare emergency kits and monitor for ground fissures or tilting poles.',
    ];
  }
  if (warningColor === 'YELLOW') {
    return [
      'Issue localized watch advisory for commuters and hillside communities along the monitored corridor.',
      'Inspect slope-toe retaining walls, weep holes, and roadside drainage channels for silt blockage.',
      `Track upcoming 24-hour rainfall forecasts closely given ${params.slopeAngleDeg}° slope inclination.`,
    ];
  }
  return [
    'Maintain routine monitoring schedule and standard drainage maintenance across hillside culverts.',
    'Keep local community alert contacts and evacuation route signage verified ahead of active monsoon spells.',
  ];
}

/**
 * Combines static NER site profiles with live Open-Meteo records (when available)
 * and applies optional stress-testing simulation multipliers with full provenance transparency.
 */
export function buildMonitoredStations(
  liveWeatherMap: Record<string, LiveWeatherRecord>,
  scenario: DataScenario
): MonitoredStation[] {
  return NER_STATION_PROFILES.map((profile) => {
    const live = liveWeatherMap[profile.id];

    // Base live values (if weather hasn't loaded yet, use neutral dry-season fallback tagged clearly as simulated)
    const baseTemp = live ? live.temperatureC : 21.5;
    const baseHumidity = live ? live.humidityPct : 74;
    const baseRainRate = live ? live.rainfallIntensityMmHr : 0.4;
    const baseCum7d = live ? live.cumulative7dRainMm : 26.0;
    const baseForecast24h = live ? live.forecast24hRainMm : 8.5;
    const baseMoisture = live ? live.surfaceSoilMoisturePct : 34;

    let rainfallIntensityMmHr = baseRainRate;
    let cumulative7dRainMm = baseCum7d;
    let forecast24hRainMm = baseForecast24h;
    let soilMoisturePct = baseMoisture;
    let groundDisplacementMm = profile.baseSimulatedDisplacementMm;
    let weatherDescription = live ? live.weatherDescription : 'Awaiting live meteorological sync';

    // Apply transparent scenario stress factors ONLY when user explicitly activates a simulation mode
    if (scenario === 'monsoon_surge') {
      // Regional SW monsoon active trough concentrated along high-susceptibility Himalayan/Purvanchal ridges
      const regionalFactor = profile.geologicalSusceptibility;
      rainfallIntensityMmHr = Number((baseRainRate + 8 + regionalFactor * 18).toFixed(1));
      cumulative7dRainMm = Number((baseCum7d + 85 + regionalFactor * 120).toFixed(1));
      forecast24hRainMm = Number((baseForecast24h + 45 + regionalFactor * 60).toFixed(1));
      soilMoisturePct = Math.min(72, Math.round(baseMoisture + 14 + regionalFactor * 18));
      groundDisplacementMm = Number((profile.baseSimulatedDisplacementMm * (1.4 + regionalFactor * 1.3)).toFixed(1));
      weatherDescription = 'Simulated Heavy Monsoon Trough';
    } else if (scenario === 'extreme_saturation') {
      // Cloudburst + prolonged 7-day monsoon saturation scenario
      const regionalFactor = profile.geologicalSusceptibility;
      rainfallIntensityMmHr = Number((baseRainRate + 16 + regionalFactor * 26).toFixed(1));
      cumulative7dRainMm = Number((baseCum7d + 150 + regionalFactor * 165).toFixed(1));
      forecast24hRainMm = Number((baseForecast24h + 85 + regionalFactor * 95).toFixed(1));
      soilMoisturePct = Math.min(82, Math.round(baseMoisture + 22 + regionalFactor * 24));
      groundDisplacementMm = Number((profile.baseSimulatedDisplacementMm * (2.1 + regionalFactor * 1.9)).toFixed(1));
      weatherDescription = 'Simulated Extreme Cloudburst & Saturation';
    } else if (live) {
      // Under live weather, simulated demo inclinometer responds realistically to real antecedent rainfall
      const rainBoost = Math.min(6.5, live.cumulative7dRainMm / 45 + live.rainfallIntensityMmHr * 0.25);
      groundDisplacementMm = Number((profile.baseSimulatedDisplacementMm + rainBoost).toFixed(1));
    }

    const displacementRateMmDay = Number(
      (groundDisplacementMm * (scenario === 'extreme_saturation' ? 0.34 : scenario === 'monsoon_surge' ? 0.22 : 0.09)).toFixed(2)
    );

    const risk = computeDeterministicRisk({
      rainfallIntensityMmHr,
      cumulative7dRainMm,
      soilMoisturePct,
      groundDisplacementMm,
      slopeAngleDeg: profile.slopeAngleDeg,
      soilType: profile.soilType,
      temperatureC: baseTemp,
      geologicalCondition: profile.geologicalCondition,
    });

    const hourlySeries = live
      ? live.hourlySeries.map((pt) => {
          if (scenario === 'live') return pt;
          const mult = scenario === 'extreme_saturation' ? 2.4 : 1.7;
          const addRain = scenario === 'extreme_saturation' ? 9.5 * profile.geologicalSusceptibility : 4.5 * profile.geologicalSusceptibility;
          return {
            ...pt,
            rainMm: Number((pt.rainMm * mult + addRain).toFixed(1)),
            soilMoisturePct: Math.min(82, Math.round(pt.soilMoisturePct + (scenario === 'extreme_saturation' ? 24 : 14))),
          };
        })
      : [];

    return {
      ...profile,
      temperatureC: Number(baseTemp.toFixed(1)),
      humidityPct: Math.min(100, Math.round(scenario === 'live' ? baseHumidity : Math.max(baseHumidity, 88))),
      rainfallIntensityMmHr,
      cumulative7dRainMm,
      forecast24hRainMm,
      soilMoisturePct,
      weatherDescription,
      weatherSource:
        scenario === 'live'
          ? live
            ? 'Live Weather Analysis (Open-Meteo)'
            : 'Simulated Demo Telemetry'
          : 'Simulated Stress Scenario',
      weatherFetchedAt: live ? live.fetchedAt : null,
      hourlySeries,
      groundDisplacementMm,
      displacementRateMmDay,
      sensorSource: scenario === 'live' ? 'Simulated Demo Telemetry' : 'Simulated Stress Scenario',
      riskScore: risk.riskScore,
      riskLevel: risk.riskLevel,
      warningColor: risk.warningColor,
      contributingFactors: risk.contributingFactors,
      precautionaryRecommendations: risk.precautionaryRecommendations,
    };
  });
}

export function generateAutomatedAlerts(
  stations: MonitoredStation[],
  scenario: DataScenario,
  existingAcknowledgedIds: Set<string>,
  customAiAlerts: EarlyWarningAlert[]
): EarlyWarningAlert[] {
  const nowIso = new Date().toISOString();

  const autoAlerts: EarlyWarningAlert[] = stations
    .filter((st) => st.warningColor !== 'GREEN')
    .sort((a, b) => b.riskScore - a.riskScore)
    .map((st) => {
      const id = `auto-${st.id}-${scenario}-${st.warningColor}`;
      const topFactors = st.contributingFactors
        .slice(0, 3)
        .map((f) => `${f.factor}: ${f.explanation}`);

      const severityHeadline =
        st.warningColor === 'RED'
          ? `CRITICAL landslide warning at ${st.name} (${st.riskScore}/100). Immediate evacuation & corridor closure advised.`
          : st.warningColor === 'ORANGE'
          ? `HIGH landslide risk detected along ${st.name} (${st.riskScore}/100). Activate DDMA standby and slope watch.`
          : `MODERATE landslide watch at ${st.name} (${st.riskScore}/100). Elevated saturation / steep slope conditions.`;

      return {
        id,
        stationId: st.id,
        stationName: st.name,
        district: st.district,
        state: st.state,
        warningColor: st.warningColor,
        riskLevel: st.riskLevel,
        riskScore: st.riskScore,
        issuedAt: st.weatherFetchedAt ?? nowIso,
        sourceLabel:
          scenario === 'live'
            ? 'Automated Threshold Monitor (Live Weather + Simulated Sensor)'
            : `Automated Threshold Monitor (${scenario === 'extreme_saturation' ? 'Extreme Saturation Sim' : 'Monsoon Surge Sim'})`,
        summary: severityHeadline,
        contributingFactors: topFactors,
        affectedAssets: [...st.affectedRoads, ...st.affectedVillages.slice(0, 2)],
        recommendations: st.precautionaryRecommendations,
        acknowledged: existingAcknowledgedIds.has(id),
      };
    });

  return [...customAiAlerts, ...autoAlerts].sort((a, b) => {
    const order: Record<WarningColor, number> = { RED: 4, ORANGE: 3, YELLOW: 2, GREEN: 1 };
    if (order[b.warningColor] !== order[a.warningColor]) {
      return order[b.warningColor] - order[a.warningColor];
    }
    return b.riskScore - a.riskScore;
  });
}

export function formatIstTimestamp(isoString: string | null): string {
  if (!isoString) return 'Not synced';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(isoString)) + ' IST';
  } catch {
    return isoString;
  }
}
