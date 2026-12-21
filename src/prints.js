// Each plate is drawn in its own 200 × 220 print area.
export const editions=['月光列车','蓝调港湾','林间篝火','极地之星','雪松小径','金色山谷','夜航','雾中灯塔','候鸟归来','春日邮局','远岸','大雪将至','初升的月','霜花森林','烟火夜','冬眠','红屋顶','满月湖','雪山边境','灯火人家']
const cache=new Map()
export function printCard(i,name){
 if(cache.has(i))return cache.get(i)
 const [sky,green,red,honey]=[
 ['#214655','#63998b','#c34e37','#f7c264'],['#802f32','#daa45c','#d86541','#ffc675'],
 ['#275352','#80ada2','#cf5438','#f0af58'],['#263c59','#7288a1','#bf5946','#e6b867'],
 ['#3d5655','#92a975','#a74239','#edc15e']][i%5]
 const paper='#fff1cf',dark='#1d3035'
 const path=(d,f=paper,stroke='none',w=2)=>`<path d="${d}" fill="${f}" stroke="${stroke}" stroke-width="${w}"/>`
 const line=(d,f=paper,w=3)=>path(d,'none',f,w)
 const dot=(x,y,r,f=paper)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`
 const at=(x,y,s,a,content)=>`<g transform="translate(${x} ${y}) scale(${s}) rotate(${a})">${content}</g>`
 const repeat=(n,f)=>Array.from({length:n},(_,k)=>f(k)).join('')
 const star=(x,y,r=1)=>at(x,y,r,0,path('M0 -23L6 -5L19 0L5 5L0 23L-5 5L-19 0L-6 -5Z',honey))
 const pine=(x,y,z)=>at(x,y,z,0,path('M-4 0V-20H4V0Z',dark)+path('M0 -99L-20 -57L-11 -60L-29 -30L-18 -34L-36 -10L0 -16L36 -10L18 -34L29 -30L11 -60L20 -57Z',green)+line('M-23 -38L0 -50L25 -38M-17 -63L0 -73L17 -63',paper,4))
 const house=(x,y,z)=>at(x,y,z,0,path('M-45 0V-56L0 -94L45 -56V0Z',red)+path('M-34 -60V-98H-21V-60Z',red)+line('M-54 -49L0 -100L54 -49',paper,9)+path('M-30 -46H-9V-23H-30ZM11 0V-47H31V0Z',honey)+line('M-20 -46V-23M-30 -35H-9',sky,2))
 const mountain=path('M0 175L45 91L79 134L129 68L200 165V220H0Z',green)+path('M96 111L129 68L169 123L132 100L126 112L120 98Z')
 const hill=path('M0 184Q66 146 200 180V220H0Z')
 const water=repeat(6,k=>line(`M${k*13} ${169+k*8}h${184-k*26}`,k%2?green:honey,2))
 const moon=(x=134,y=63,r=34)=>dot(x,y,r,honey)
 const boat=at(100,164,1,0,path('M-69 -18H68L45 5H-49Z',red)+line('M0 -19V-115',honey)+path('M-6 -27H-57L-6 -110ZM7 -27L53 -27L7 -92Z'))
 const train=path('M18 152H34V104H89V123H122V85H175V152Z',red)+path('M44 114H76V137H44ZM130 95H165V129H130Z',honey)+line('M113 86H185M13 151H192',paper,6)+repeat(3,j=>dot(49+j*51,159,16,dark)+dot(49+j*51,159,9,honey))+line('M0 179H200',paper,4)
 const deer=path('M110 191L73 138L51 101L75 106Q100 85 125 106L148 101L127 136Z',red)+line('M84 104L50 78L47 34M51 74L24 59L19 44M49 56L69 38M119 102L151 74L154 34M152 71L177 56L182 41M151 54L130 35',honey,6)+dot(83,130,4,dark)+dot(117,130,4,dark)+dot(105,171,10,honey)
 const burst=(x,y,s)=>at(x,y,s,0,repeat(12,j=>at(0,0,1,30*j,line('M0 7V40M0 45V50',j%2?honey:paper,3))))
 const snow=repeat(6,k=>at(100,110,1,60*k,line('M0 0V-82M-18 -63L0 -44L18 -63M-12 -32L0 -20L12 -32',paper,5)))
 const plates=[
 at(100,110,1,-12,path('M-77 -49H77V49H-77Z')+line('M-76 49L-12 -5M76 49L12 -5M-77 -49L0 15L77 -49',red)+dot(0,9,18,red)+star(0,9,.56)),
 line('M73 30Q100 14 127 30',honey,6)+path('M94 126Q-9 61 15 161L95 150M106 126Q209 61 185 161L105 150')+path('M100 80L49 187H151Z',honey)+dot(100,67,23)+star(100,133),
 path('M68 35H132V60Q179 73 179 140V182Q179 193 166 193H34Q21 193 21 182V140Q21 73 68 60Z',green,paper,4)+line('M63 34H137',honey,9)+house(106,165,.79)+pine(56,174,.71)+star(111,69,.64),
 moon(101,87,66)+deer,
 repeat(5,j=>at(100,110,1,72*j,path('M0 0L-27 -39L-18 -43L-26 -70L-11 -69L0 -94L19 -67L33 -65L19 -44L29 -38Z',green)+line('M0 0V-77',paper,2)))+dot(86,102,16,red)+dot(115,102,16,red)+dot(101,127,16,red),
 hill+house(100,183,1.38)+repeat(6,j=>dot(50+20*j,123,6,j%2?paper:green)),
 path('M27 56L102 112L176 51L147 171L85 148L59 192Z',paper)+path('M27 56L101 113L59 192Z',honey)+path('M133 89L160 27L186 79L151 135Z',red)+dot(156,73,4,dark),
 path('M42 53L78 84L100 26L122 84L158 53L145 107H55Z',honey)+dot(100,130,43,paper)+path('M27 205L66 151L100 187L134 151L173 205Z',green)+star(100,83,.7)+dot(86,128,3,sky)+dot(114,128,3,sky),
 line('M101 190V100',green,7)+path('M100 156Q55 172 42 126Q83 123 100 156M100 176Q124 133 164 143Q146 191 100 176',green)+repeat(7,j=>at(100,81,1,j*360/7,dot(0,-26,27,red)))+line('M62 72Q102 132 135 64Q100 33 80 69Q100 98 115 67'),
 train+repeat(4,k=>dot(55+k*21,87-k*15,8+k*3)),
 moon()+mountain+train,
 moon(65,84)+water+boat,
 pine(37,179,1.4)+pine(158,179,1.15)+line('M45 182L155 157M45 157L155 182',honey,12)+path('M100 168Q43 171 84 94L94 118L111 49Q163 161 100 168Z',red)+path('M103 163Q80 150 110 105Q130 151 103 163',honey),
 mountain+star(100,79,2.45)+hill,
 hill+pine(104,177,1.59)+repeat(8,k=>dot(68+(k*23)%63,105+k*8,4,honey))+star(104,34,.55),
 moon(63,82,37)+mountain+path('M0 141Q107 222 200 119V220H0Z',honey)+pine(157,190,.89),
 moon(110,89,48)+dot(130,72,43,sky)+water+at(10,46,.81,0,boat)+star(63,56,.55),
 path('M62 185L82 64H118L138 185Z')+path('M72 120H128L132 146H68ZM65 72V36L100 11L135 36V72Z',red)+path('M78 43H122V61H78Z',honey)+line('M0 52H78M122 52H200',honey,5)+hill,
 moon(112,99,50)+repeat(4,j=>at(42+j*38,70+j%2*40,.65,12,line('M-32 -9Q-12 -12 0 9Q16 -12 32 -9',dark,6)))+hill,
 path('M82 181H118V83H82ZM37 144V72Q37 21 101 21Q163 21 163 72V144Z',red)+line('M58 70H142',dark,10)+path('M68 88H132V128H68Z')+line('M68 88L100 110L132 88',red)+hill,
 mountain+water+pine(42,169,.82)+pine(73,169,.54)+at(78,86,.43,0,boat),
 snow+dot(100,110,14,red),
 moon(96,96,64)+dot(123,77,61,sky)+star(131,89,1.54)+mountain,
 hill+pine(54,174,1.16)+pine(119,180,1.54)+pine(167,199,1.02),
 burst(71,68,.98)+burst(147,93,.79)+burst(82,138,.54)+house(117,208,.57),
 dot(100,127,62,green)+dot(50,80,24,green)+dot(150,80,24,green)+dot(100,140,30)+dot(100,127,12,dark)+line('M60 110q11 8 20 0M120 110q11 8 20 0M100 135v12',dark,4)+star(151,39,.55),
 hill+house(51,182,.73)+house(130,161,1.09)+pine(176,186,.72),
 moon(100,89,58)+path('M0 105L58 156L114 127L143 143L200 103V163H0Z',green)+water,
 mountain+hill+path('M128 69V27L169 40L128 51',red,paper,2)+pine(49,196,.9),
 repeat(3,j=>house(48+j*52,121+j*29,.82))+star(124,38,.8)
 ]
 let seed=444+i
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const stamp=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 360" width="640" height="960"><rect width="240" height="360" fill="${paper}"/><rect x="6" y="6" width="228" height="348" fill="none" stroke="${sky}" stroke-dasharray="2 5"/><rect x="13" y="13" width="214" height="334" fill="${sky}"/><rect x="19" y="19" width="202" height="257" fill="none" stroke="${honey}"/><g transform="translate(20 46)" stroke-linejoin="round" stroke-linecap="round">${repeat(56,()=>dot(Math.floor(rand()*196+2),Math.floor(rand()*210),rand()*1.4+.36))}${plates[i]}</g><g fill="${paper}" font-family="serif"><text x="29" y="40" font-size="14">冬 日 邮 政</text><text x="210" y="41" font-size="18" text-anchor="end">${String(i+1).padStart(2,'0')}</text><text x="120" y="310" text-anchor="middle" font-size="21" letter-spacing="2">${name}</text><text x="120" y="332" text-anchor="middle" font-size="11" letter-spacing="4">NOËL · 12 / 25</text></g></svg>`
 cache.set(i,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(stamp))
 return cache.get(i)
}
