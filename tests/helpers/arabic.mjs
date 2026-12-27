// Arabic counts: 3 to 10 take the plural (7 أيام), other numbers the singular (30 يومًا), and 1 and 2 have their own words.
const PLURAL="أيام|دروس|أسئلة|أشخاص|أحرف|وحدات|دقائق|ساعات|أسابيع|أشهر|أدلة|حسابات|أوامر|أفكار|جلسات",SINGULAR="يومًا|درسًا|سؤالًا|شخصًا|حرفًا|أسبوعًا|شهرًا|دليلًا|حسابًا|أمرًا";
const pattern=new RegExp(`(?<![\\d.,/:%+–-])(\\d+) (${PLURAL}|${SINGULAR})(?![\\u0621-\\u0652])`,"g"),plural=new RegExp(`^(${PLURAL})$`);
export const wrongCounts=text=>[...text.matchAll(pattern)].filter(([,n,word])=>{const rest=Number(n)%100,few=rest>=3&&rest<=10;return plural.test(word)?!few:few||n==="1"||n==="2";}).map(m=>m[0]);
