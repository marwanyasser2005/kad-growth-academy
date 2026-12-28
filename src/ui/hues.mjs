// The colour family of every course. One place feeds the pages, the drawings and the certificates.
// a: buttons and text on white (at least 4.5:1), m: brighter for graphics, b: pastel for dark surfaces, d: deep,
// p and o: a full panel and the text on it. t, l, r, n: a coloured building (top, left, right, dark window).
// ml, mr, mw, mx, mn: the white model of the same building on a coloured panel.
export const HUES={
  soft:{a:"#CE2D87",m:"#F252A6",b:"#FE99C7",d:"#560334",p:"#CE2D87",o:"#FFFFFF",t:"#FEBFDA",l:"#F656A9",r:"#C01A7B",n:"#841D55",ml:"#FDD4E5",mr:"#EDA5C4",mw:"#D64992",mx:"#B32574",mn:"#94195F"},
  lead:{a:"#D63139",m:"#FC5858",b:"#FFA09A",d:"#5C010B",p:"#D63139",o:"#FFFFFF",t:"#FEC4BF",l:"#FE5C5C",r:"#C9212E",n:"#892124",ml:"#FFD6D3",mr:"#F1A8A2",mw:"#DE4E4E",mx:"#BA2A31",mn:"#9B1E25"},
  digital:{a:"#166CE5",m:"#5496FE",b:"#97BFFE",d:"#002967",p:"#166CE5",o:"#FFFFFF",t:"#BBD6FF",l:"#5A9AFE",r:"#0F67E0",n:"#144998",ml:"#D1E3FE",mr:"#9CBFF7",mw:"#3B82F0",mx:"#1A63CE",mn:"#1050AC"},
  ai:{a:"#9549E1",m:"#B370FE",b:"#CDAAFE",d:"#3B175E",p:"#9549E1",o:"#FFFFFF",t:"#DEC9FE",l:"#B575FF",r:"#8A3DD4",n:"#5F2F90",ml:"#E8D9FF",mr:"#CAAFF1",mw:"#9F5FE6",mx:"#813FC4",mn:"#6A31A3"},
  aieng:{a:"#655DED",m:"#8688FF",b:"#B0B7FF",d:"#262067",p:"#655DED",o:"#FFFFFF",t:"#CBD0FE",l:"#898CFF",r:"#5E53E3",n:"#413D9A",ml:"#DBDFFE",mr:"#B2B8F9",mw:"#7472F4",mx:"#5952D1",mn:"#4841AE"},
  practice:{a:"#017D93",m:"#2BA9C2",b:"#5CD0EA",d:"#01343E",p:"#017D93",o:"#FFFFFF",t:"#ACDEEB",l:"#30ACC6",r:"#077C91",n:"#045766",ml:"#CFE6EC",mr:"#9BC6D1",mw:"#2895AB",mx:"#047689",mn:"#056070"},
  pm:{a:"#C34B01",m:"#EB6E35",b:"#FFA47E",d:"#501A00",p:"#C34B01",o:"#FFFFFF",t:"#FFC5AE",l:"#EF7138",r:"#B74600",n:"#803107",ml:"#FAD9CC",mr:"#E8AF97",mw:"#CF612F",mx:"#AD4202",mn:"#8F3400"},
  data:{a:"#068076",m:"#2BAEA1",b:"#5CD5C7",d:"#013631",p:"#068076",o:"#FFFFFF",t:"#ACE1D9",l:"#30B1A4",r:"#068076",n:"#035A52",ml:"#CFE7E3",mr:"#9BC8C2",mw:"#28998E",mx:"#037A70",mn:"#05635B"},
  security:{a:"#0277B0",m:"#3CA2E0",b:"#76C7FF",d:"#00314C",p:"#0277B0",o:"#FFFFFF",t:"#AEDBFB",l:"#40A5E3",r:"#0076AF",n:"#0B5279",ml:"#CFE5F4",mr:"#9DC3DF",mw:"#368EC5",mx:"#0770A5",mn:"#035B88"},
  business:{a:"#058255",m:"#3DB07C",b:"#68D7A1",d:"#003821",p:"#058255",o:"#FFFFFF",t:"#B0E2C6",l:"#41B47F",r:"#018455",n:"#0A5C3B",ml:"#D0E8DA",mr:"#9ECAB1",mw:"#379B6D",mx:"#027D51",mn:"#006641"},
  innovation:{a:"#9D6604",m:"#CE8708",b:"#F8AC3D",d:"#412700",p:"#F9AD26",o:"#14163A",t:"#F3CD9E",l:"#D38A00",r:"#976100",n:"#6A4402",ml:"#F8DCBC",mr:"#DFB682",mw:"#B77700",mx:"#905C01",mn:"#754B01"},
  onboarding:{a:"#36820D",m:"#62AE45",b:"#8CD472",d:"#113800",p:"#36820D",o:"#FFFFFF",t:"#BBE1AE",l:"#65B248",r:"#37830F",n:"#2A5B16",ml:"#D5E8CF",mr:"#A8C99D",mw:"#579A3D",mx:"#397B1B",mn:"#2C6511"}
};
const NAMES=Object.keys(HUES);
// A course that the company wrote itself always gets the same colour out of the family.
export function hueName(id){
  if(HUES[id])return id;let n=0;for(const c of String(id))n=(n*31+c.charCodeAt(0))>>>0;return NAMES[n%NAMES.length];
}
export const hue=id=>HUES[hueName(id)];
export const hueStyle=id=>{const h=hue(id);return `--a:${h.a};--a2:${h.m};--a3:${h.b};--ad:${h.d};--p:${h.p};--po:${h.o}`;};
