function paintSky() {
  const canvas = document.getElementById('sky');
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  const day = document.documentElement.dataset.theme === 'light';
  let seed = 41;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for(let i=0; !day && i<170; i++) {
    const x=random()*width, y=random()*height*.77;
    ctx.fillStyle='rgba(228,239,255,'+(.25+random()*.65)+')';
    const r=random()*1.3+.3;
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    if(i%27===0){ctx.fillRect(x-4,y-.5,8,1);ctx.fillRect(x-.5,y-4,1,8);}
  }
  const moonX=width*.84,moonY=height*.24;
  ctx.fillStyle='#ffefd6';ctx.beginPath();ctx.arc(moonX,moonY,15,0,Math.PI*2);
  if (!day) ctx.arc(moonX+6,moonY-4,13,0,Math.PI*2,true);
  ctx.fill('evenodd');
  const hills = day ? ['#d4c9bd','#c7b9ae','#bbaaa7','#a597a1','#918599'] :
    ['#536d97','#3f587e','#293f60','#192b44','#101b2c'];
  for(let layer=0;layer<5;layer++){
    ctx.beginPath();ctx.moveTo(0,height);
    for(let x=0;x<=width+8;x+=8){
      const u=x/width;
      const elevation=Math.pow(Math.abs(2*u-1),1.6);
      const wave=(Math.sin(u*19+layer*2)*.045+Math.sin(u*43+layer)*.019)*elevation;
      ctx.lineTo(x,height*(.83+layer*.037-elevation*(.24-layer*.036)+wave));
    }
    ctx.lineTo(width,height);ctx.closePath();
    ctx.fillStyle=hills[layer];ctx.fill();
  }
}
new ResizeObserver(paintSky).observe(document.querySelector('.night'));

// Remove only the white studio backdrop connected to the outside edge.
function cutout(image,canvas){
  canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,0,0);
  const frame=ctx.getImageData(0,0,canvas.width,canvas.height);
  const rgba=frame.data, width=canvas.width, size=width*canvas.height;
  const queue=new Int32Array(size);
  let read=0,write=0;
  function visit(index){
    const p=index*4;
    if(rgba[p+3] && Math.min(rgba[p],rgba[p+1],rgba[p+2])>232){
      rgba[p+3]=0;queue[write++]=index;
    }
  }
  for(let i=0;i<width;i++){visit(i);visit(size-1-i);}
  for(let i=0;i<size;i+=width){visit(i);visit(i+width-1);}
  while(read<write){
    const p=queue[read++];
    if(p%width) visit(p-1);
    if(p%width<width-1) visit(p+1);
    if(p>=width) visit(p-width);
    if(p+width<size) visit(p+width);
  }
  ctx.putImageData(frame,0,0);
}
function featuredBottles() {
  let previous = [];
  try { previous = JSON.parse(sessionStorage.getItem('fragger.featured') || '[]'); } catch {}
  const previousNames = new Set(Array.isArray(previous) ? previous : []);
  const candidates = [...importedScents, ...additionalScents, ...rasasiScents].filter(item => item.image && !previousNames.has(item.name));
  const picks = [];
  while (picks.length < 3 && candidates.length) {
    const index = Math.floor(Math.random() * candidates.length);
    const [item] = candidates.splice(index, 1);
    if (!picks.some(pick => pick.name === item.name)) picks.push(item);
  }
  try { sessionStorage.setItem('fragger.featured',JSON.stringify(picks.map(item => item.name))); } catch {}
  return picks;
}
for(const item of featuredBottles()){
  const specimen=document.createElement('div'),canvas=document.createElement('canvas');
  const label=document.createElement('span');
  specimen.className='specimen';label.textContent=item.name;
  specimen.append(canvas,label);
  document.querySelector('.shelf').append(specimen);
  const photo=new Image();photo.onload=()=>cutout(photo,canvas);photo.src=item.image;
}
const themeSwitch = document.getElementById('theme-switch');
function syncSwitch() {
  const day = document.documentElement.dataset.theme === 'light';
  themeSwitch.setAttribute('aria-pressed',String(day));
  themeSwitch.title = day ? 'Switch to dark mode' : 'Switch to light mode';
  themeSwitch.firstElementChild.textContent = day ? '☾' : '☀';
}
themeSwitch.onclick = () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('fragger.theme',root.dataset.theme); } catch {}
  syncSwitch();
  paintSky();
};
syncSwitch();
