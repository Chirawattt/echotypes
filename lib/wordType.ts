const THAI: Record<string, string> = {
  n: 'คำนาม',
  v: 'คำกริยา',
  'modal v': 'กริยาช่วย',
  'auxiliary v': 'กริยาช่วย',
  adj: 'คำคุณศัพท์',
  adv: 'คำกริยาวิเศษณ์',
  pron: 'คำสรรพนาม',
  prep: 'คำบุพบท',
  conj: 'คำสันธาน',
  det: 'คำกำหนดนาม',
  exclam: 'คำอุทาน',
  number: 'ตัวเลข',
};

/** "n., v." from the word list becomes "คำนาม (n.), คำกริยา (v.)". Anything unknown is left as it is. */
export const thaiWordType = (type: string) =>
  type.split(/[,/]/).map((part) => part.trim()).filter(Boolean).map((part) => {
    const thai = THAI[part.replace(/\.$/, '')];
    return thai ? `${thai} (${part})` : part;
  }).join(', ');
