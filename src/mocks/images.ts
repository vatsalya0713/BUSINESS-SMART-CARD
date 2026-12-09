/** Demo imagery (Unsplash, verified 200). Used only by mock data. */
export function unsplash(id: string, w = 800, h?: number) {
  const size = h ? `&h=${h}&fit=crop` : "";
  return `https://images.unsplash.com/photo-${id}?auto=format&q=75&w=${w}${size}`;
}

export const IMG = {
  // People
  doctorFemale: "1559839734-2b71ea197ec2",
  doctorMale: "1612349317150-e413f6a5b16d",
  womanSmile: "1494790108377-be9c29b29330",
  womanPro: "1573496359142-b8d87734a5a2",
  woman2: "1438761681033-6461ffad8d80",
  woman3: "1580489944761-15a19d654956",
  woman4: "1534528741775-53994a69daeb",
  woman5: "1544005313-94ddf0286df2",
  woman6: "1531123897727-8f129e1688ce",
  man1: "1507003211169-0a1dd7228f2d",
  man2: "1500648767791-00dcc994a43e",
  man3: "1472099645785-5658abf4ff4e",
  manSuit: "1560250097-0b93528c311a",
  man4: "1506794778202-cad84cf45f1d",
  man5: "1568602471122-7832951cc4c5",
  man6: "1599566150163-29194dcaad36",
  // Places & work
  clinic: "1629909613654-28e377c37b09",
  medical: "1576091160399-112ba8d25d1d",
  medical2: "1607990281513-2c110a25bd8c",
  house1: "1600585154340-be6161a56a0c",
  house2: "1600596542815-ffad4c1539a9",
  house3: "1512917774080-9991f1c4c750",
  interior1: "1600607687939-ce8a6c25118c",
  interior2: "1586023492125-27b2c045efd7",
  bedroom: "1505691938895-1758d7feb511",
  design1: "1561070791-2526d30994b5",
  design2: "1558655146-9f40138edfeb",
  design3: "1626785774573-4b799315345d",
  coffee1: "1509042239860-f550ce710b93",
  coffee2: "1447933601403-0c6688de566e",
  cafe: "1554118811-1e0d58224f24",
  coffeeCup: "1495474472287-4d71bcdd2085",
  restaurant: "1517248135467-4c7edcad34c4",
  office: "1497366216548-37526070297c",
  team1: "1521737604893-d14cc237f11d",
  team2: "1522071820081-009f0129c71c",
  laptops: "1519389950473-47ba0277781c",
  analytics: "1551288049-bebda4e38f71",
  meeting: "1542744173-8e7e53415bb0",
} as const;

export const avatar = (id: string) => unsplash(id, 240, 240);
