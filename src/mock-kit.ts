export type PadGroup = 'drums' | 'textures' | 'melodic' | 'fx' | 'chop'
export type PadSourceType = 'generated' | 'uploaded' | 'resampled'

export type Pad = {
  id: string
  label: string
  keyTrigger: string
  group: PadGroup
  sampleName: string
  sampleFile: string
  sampleUrl: string
  sourceType: PadSourceType
  durationLabel: string
  gain: number
}

export type BankKitId = 'A' | 'B' | 'C' | 'D'

const normalizedBasePathBySource = {
  '/mock-samples/': '/normalized-samples/A/',
  '/kraftwerk-kit/': '/normalized-samples/B/',
  '/ice-kit/': '/normalized-samples/C/',
  '/acoustic-guitar/': '/normalized-samples/D/',
} as const

const getNormalizedSampleFile = (sampleFile: string) =>
  sampleFile.replace(/\.[^.]+$/, '.wav')

const createPad = (
  id: string,
  label: string,
  keyTrigger: string,
  group: PadGroup,
  sampleName: string,
  sampleFile: string,
  gain: number,
  basePath = '/mock-samples/',
): Pad => ({
  id,
  label,
  keyTrigger,
  group,
  sampleName,
  sampleFile,
  sampleUrl:
    (normalizedBasePathBySource[basePath as keyof typeof normalizedBasePathBySource] ?? basePath)
    + encodeURIComponent(getNormalizedSampleFile(sampleFile)),
  sourceType: 'uploaded',
  durationLabel: 'fixture audio',
  gain,
})

export const PAD_KEY_TRIGGER_BY_ID: Record<string, string> = {
  'pad-1': 'Z',
  'pad-2': 'X',
  'pad-3': 'C',
  'pad-4': 'V',
  'pad-5': 'A',
  'pad-6': 'S',
  'pad-7': 'D',
  'pad-8': 'F',
  'pad-9': 'Q',
  'pad-10': 'W',
  'pad-11': 'E',
  'pad-12': 'R',
  'pad-13': '1',
  'pad-14': '2',
  'pad-15': '3',
  'pad-16': '4',
}

/**
 * Reorder a 16-pad bank into classic MPC2000XL physical layout:
 * Pad 13–16 across the top row down to Pad 1–4 across the bottom row
 * (so Pad 1 / Kick sits at bottom-left, matching the 3D hardware).
 */
export const getMpcOrderedPads = (pads: Pad[]): Pad[] => {
  const rows: Pad[][] = []
  for (let i = 0; i < pads.length; i += 4) {
    rows.push(pads.slice(i, i + 4))
  }
  return rows.reverse().flat()
}

export const bankKits: Record<BankKitId, Pad[]> = {
  A: [
    createPad('pad-1', 'Kick 01', 'Z', 'drums', 'BD Short and Clean', 'BD Short and Clean.wav', 1.0),
    createPad('pad-2', 'Snare 02', 'X', 'drums', 'SD Classic Snare', 'SD Classic Snare.wav', 0.92),
    createPad('pad-3', 'Hat 03', 'C', 'drums', 'HH Short', 'HH Short.wav', 0.68),
    createPad('pad-4', 'Open Hat 04', 'V', 'drums', 'HHO Longuish', 'HHO Longuish.wav', 0.7),
    createPad('pad-5', 'Clap 05', 'A', 'textures', 'CL Analog Clap', 'CL Analog Clap.wav', 0.82),
    createPad('pad-6', 'Perc 06', 'S', 'textures', 'PC Cabasa', 'PC Cabasa.wav', 0.72),
    createPad('pad-7', 'Cowbell 07', 'D', 'textures', 'CB Cowbell', 'CB Cowbell.wav', 0.72),
    createPad('pad-8', 'Metal FX 08', 'F', 'fx', 'FX FM Metal', 'FX FM Metal.wav', 0.65),
    createPad('pad-9', 'Tom 09', 'Q', 'melodic', 'TM Lo Tom', 'TM Lo Tom.wav', 0.86),
    createPad('pad-10', 'Mid Tom 10', 'W', 'melodic', 'TM Mid Conga Var', 'TM Mid Conga Var.wav', 0.82),
    createPad('pad-11', 'Rim 11', 'E', 'melodic', 'RS Classic', 'RS Classic.wav', 0.7),
    createPad('pad-12', 'Ride 12', 'R', 'melodic', 'RD Ride Stereo', 'RD Ride Stereo.wav', 0.74),
    createPad('pad-13', 'Crash 13', '1', 'fx', 'CY Useful Mono', 'CY Useful Mono.wav', 0.7),
    createPad('pad-14', 'Blip 14', '2', 'fx', 'FX Blip', 'FX Blip.wav', 0.68),
    createPad('pad-15', 'Shaker 15', '3', 'fx', 'PC Stereo Shaker', 'PC Stereo Shaker.wav', 0.72),
    createPad('pad-16', 'Ride FX 16', '4', 'fx', 'FX Chorus Ride', 'FX Chorus Ride.wav', 0.64),
  ],
  B: [
    createPad('pad-1', 'Boing 01', 'Z', 'melodic', 'Boing', 'boing.wav', 0.82, '/kraftwerk-kit/'),
    createPad('pad-2', 'Ping 02', 'X', 'melodic', 'Ping', 'ping.wav', 0.76, '/kraftwerk-kit/'),
    createPad('pad-3', 'Boom 03', 'C', 'drums', 'Boom', 'boom.wav', 0.9, '/kraftwerk-kit/'),
    createPad('pad-4', 'Tscha 04', 'V', 'drums', 'Tscha', 'tscha.wav', 0.72, '/kraftwerk-kit/'),
    createPad('pad-5', 'Musique 05', 'A', 'melodic', 'Musique', 'musique.wav', 0.74, '/kraftwerk-kit/'),
    createPad('pad-6', 'Non-Stop 06', 'S', 'melodic', 'Non-Stop', 'non-stop.wav', 0.74, '/kraftwerk-kit/'),
    createPad('pad-7', 'Techno 07', 'D', 'fx', 'Techno', 'techno.wav', 0.72, '/kraftwerk-kit/'),
    createPad('pad-8', 'Pop 08', 'F', 'textures', 'Pop', 'pop.wav', 0.74, '/kraftwerk-kit/'),
    createPad('pad-9', 'Bass Drum 09', 'Q', 'drums', 'Bass Drum', 'bass-drum.wav', 1.0, '/kraftwerk-kit/'),
    createPad('pad-10', 'Snare 10', 'W', 'drums', 'Snare', 'snare.wav', 0.88, '/kraftwerk-kit/'),
    createPad('pad-11', 'Bell 11', 'E', 'textures', 'Bell', 'bell.wav', 0.72, '/kraftwerk-kit/'),
    createPad('pad-12', 'Lasers 12', 'R', 'fx', 'Lasers', 'lasers.wav', 0.66, '/kraftwerk-kit/'),
    createPad('pad-13', 'Melody 13', '1', 'melodic', 'Melody', 'melody.wav', 0.72, '/kraftwerk-kit/'),
    createPad('pad-14', 'Synth 14', '2', 'fx', 'Synth', 'synth.wav', 0.7, '/kraftwerk-kit/'),
    createPad('pad-15', 'Low Boing 15', '3', 'melodic', 'Low Boing', 'low-boing.wav', 0.78, '/kraftwerk-kit/'),
    createPad('pad-16', 'Ahh 16', '4', 'fx', 'Ahh', 'ahh.wav', 0.68, '/kraftwerk-kit/'),
  ],
  C: [
    createPad('pad-1', 'Stomp 01', 'Z', 'drums', 'Blade Stomp Thud', '1774400746585-pad-1-blade-stomp-thud.mp3', 1.0, '/ice-kit/'),
    createPad('pad-2', 'Crack 02', 'X', 'drums', 'Ice Crack Snap', '1774400746540-pad-2-ice-crack-snap.mp3', 0.88, '/ice-kit/'),
    createPad('pad-3', 'Scrape 03', 'C', 'drums', 'Quick Blade Scrape', '1774400746466-pad-3-quick-blade-scrape.mp3', 0.7, '/ice-kit/'),
    createPad('pad-4', 'Glide 04', 'V', 'drums', 'Gliding Edge Release', '1774400746919-pad-4-gliding-edge-release.mp3', 0.72, '/ice-kit/'),
    createPad('pad-5', 'Chop 05', 'A', 'textures', 'Double Blade Chop', '1774400748514-pad-5-double-blade-chop.mp3', 0.82, '/ice-kit/'),
    createPad('pad-6', 'Tap 06', 'S', 'textures', 'Frozen Surface Tap', '1774400749279-pad-6-frozen-surface-tap.mp3', 0.74, '/ice-kit/'),
    createPad('pad-7', 'Clank 07', 'D', 'textures', 'Blade Guard Clank', '1774400748824-pad-7-blade-guard-clank.mp3', 0.74, '/ice-kit/'),
    createPad('pad-8', 'Whoosh 08', 'F', 'fx', 'Spinning Blade Whoosh', '1774400748728-pad-8-spinning-blade-whoosh.mp3', 0.66, '/ice-kit/'),
    createPad('pad-9', 'Resonance 09', 'Q', 'melodic', 'Low Ice Resonance', '1774400751178-pad-9-low-ice-resonance.mp3', 0.88, '/ice-kit/'),
    createPad('pad-10', 'Frost 10', 'W', 'melodic', 'Mid Frost Knock', '1774400750926-pad-10-mid-frost-knock.mp3', 0.8, '/ice-kit/'),
    createPad('pad-11', 'Tick 11', 'E', 'melodic', 'Edge Tick Melody', '1774400751124-pad-11-edge-tick-melody.mp3', 0.72, '/ice-kit/'),
    createPad('pad-12', 'Shimmer 12', 'R', 'melodic', 'Sustained Glide Shimmer', '1774400751187-pad-12-sustained-glide-shimmer.mp3', 0.72, '/ice-kit/'),
    createPad('pad-13', 'Shatter 13', '1', 'fx', 'Ice Shatter Burst', '1774400754905-pad-13-ice-shatter-burst.mp3', 0.72, '/ice-kit/'),
    createPad('pad-14', 'Chirp 14', '2', 'fx', 'Blade Squeak Chirp', '1774400752826-pad-14-blade-squeak-chirp.mp3', 0.68, '/ice-kit/'),
    createPad('pad-15', 'Scatter 15', '3', 'fx', 'Ice Chip Scatter', '1774400752914-pad-15-ice-chip-scatter.mp3', 0.72, '/ice-kit/'),
    createPad('pad-16', 'Wind 16', '4', 'fx', 'Arctic Wind Carve', '1774400753041-pad-16-arctic-wind-carve.mp3', 0.68, '/ice-kit/'),
  ],
  D: [
    createPad('pad-1', 'Guitar 01', 'Z', 'melodic', 'First', 'first.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-2', 'Guitar 02', 'X', 'melodic', 'Second', 'second.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-3', 'Guitar 03', 'C', 'melodic', 'Third', 'third.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-4', 'Guitar 04', 'V', 'melodic', 'Fourth', 'fourth.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-5', 'Guitar 05', 'A', 'melodic', 'Fifth', 'fifth.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-6', 'Guitar 06', 'S', 'melodic', 'Sixth', 'sixth.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-7', 'Guitar 07', 'D', 'melodic', 'Seventh', 'seventh.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-8', 'Guitar 08', 'F', 'melodic', 'Eigth', 'eigth.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-9', 'Guitar 09', 'Q', 'melodic', 'Nineth', 'nineth.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-10', 'Guitar 10', 'W', 'melodic', 'Tenth', 'tenth.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-11', 'Guitar 11', 'E', 'melodic', 'Eleventh', 'eleventh.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-12', 'Guitar 12', 'R', 'melodic', 'Twelth', 'twelth.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-13', 'Guitar 13', '1', 'melodic', 'Thirteenth', 'thirteenth.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-14', 'Guitar 14', '2', 'melodic', 'Fourteenth', 'fourteenth.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-15', 'Guitar 15', '3', 'melodic', 'Fifteenth', 'fifteenth.wav', 0.82, '/acoustic-guitar/'),
    createPad('pad-16', 'Guitar 16', '4', 'melodic', 'Sixteenth', 'sixteenth.wav', 0.82, '/acoustic-guitar/'),
  ],
}

export const allBankPads = Object.values(bankKits).flat()
