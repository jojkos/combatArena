export interface CharacterData {
  id: string;
  name: string;
  color: number;
  speed: number;
  jumpPower: number;
  punchDamage: number;
  kickDamage: number;
  punchSpeed: number;
  kickSpeed: number;
  specialName: string;
  specialDamage: number;
  description: string;
}

export const CHARACTERS: CharacterData[] = [
  {
    id: 'blaze',
    name: 'BLAZE',
    color: 0xFF4500,
    speed: 200,
    jumpPower: 450,
    punchDamage: 8,
    kickDamage: 15,
    punchSpeed: 150,
    kickSpeed: 300,
    specialName: 'INFERNO BLAST',
    specialDamage: 20,
    description: 'A fierce warrior with burning fists',
  },
  {
    id: 'frost',
    name: 'FROST',
    color: 0x00BFFF,
    speed: 220,
    jumpPower: 420,
    punchDamage: 7,
    kickDamage: 14,
    punchSpeed: 130,
    kickSpeed: 280,
    specialName: 'ICE SHARD',
    specialDamage: 18,
    description: 'Master of ice and cold fury',
  },
  {
    id: 'shadow',
    name: 'SHADOW',
    color: 0x4B0082,
    speed: 240,
    jumpPower: 480,
    punchDamage: 6,
    kickDamage: 12,
    punchSpeed: 120,
    kickSpeed: 250,
    specialName: 'DARK WAVE',
    specialDamage: 16,
    description: 'Silent assassin from the void',
  },
  {
    id: 'thunder',
    name: 'THUNDER',
    color: 0xFFD700,
    speed: 180,
    jumpPower: 400,
    punchDamage: 10,
    kickDamage: 18,
    punchSpeed: 180,
    kickSpeed: 350,
    specialName: 'LIGHTNING BOLT',
    specialDamage: 25,
    description: 'Raw power from the storm',
  },
];
