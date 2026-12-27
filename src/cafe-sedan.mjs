// One body. Each row joins the side (x,y) and front (left edge,y) illustrations
// at the given half-width, then rounds the corners toward the centre of the bonnet.
const sections=[
  [311,10,165,55,36,5], [355,21,116,72,41,9], [443,72,62,182,53,13],
  [467,81,53,196,55,12], [537,103,39,251,55,31], [541,112,28,262,55,38],
  [547,132,20,296,55,45], [550,162,21,363,55,43], [546,181,29,405,55,34],
  [539,189,48,414,55,15]
]

// Project a triangle of a textured panel. Slightly overlap the shared seams
// so that Canvas antialiasing cannot leave a line of sky through the body.
function triangle(c,texture,a,b,d){
  const [x,y,u,v]=a, p=b[2]-u,q=b[3]-v,r=d[2]-u,s=d[3]-v
  const det=p*s-q*r,dx=b[0]-x,dy=b[1]-y,ex=d[0]-x,ey=d[1]-y
  if(dx*ey-ex*dy<.005||!det)return
  const ax=(dx*s-ex*q)/det,bx=(ex*p-dx*r)/det
  const ay=(dy*s-ey*q)/det,by=(ey*p-dy*r)/det
  const cx=x+(dx+ex)/3,cy=y+(dy+ey)/3
  c.save()
  c.beginPath()
  for(const [i,j] of [a,b,d]){
    const k=.74/Math.max(1,Math.hypot(i-cx,j-cy))
    c.lineTo(i+(i-cx)*k,j+(j-cy)*k)
  }
  c.closePath()
  c.clip()
  c.transform(ax,ay,bx,by,x-ax*u-bx*v,y-ay*u-by*v)
  c.drawImage(texture,0,0)
  c.restore()
}

// Arc length to the inner hubs, then the straight run into the yard.
export function wheelTravel(m){
  return Math.min(m.x,516)-364+m.angle*Math.hypot(126-55,72)+Math.max(0,m.y-346)
}

export function drawCafeSedan(c,art,m){
  const {angle}=m,cos=Math.cos(angle),sin=Math.sin(angle)
  const side=art.sedan,front=art.nose
  const pitch=.13*sin
  // The near front contact patch is the depth reference of the window view.
  const point=(x,y,z)=>[(x-300)*.4*cos-z*sin,
    (y-220)*.4+pitch*((x-480)*.4*sin+(z-55)*cos)]
  const quad=(image,a,b,d,e)=>{
    triangle(c,image,a,b,d)
    triangle(c,image,a,d,e)
  }
  const axleDistance=wheelTravel(m)
  const shadow=c.createRadialGradient(0,0,0,0,0,1)
  shadow.addColorStop(0,'#100e0cb0')
  shadow.addColorStop(1,'#100e0c00')
  c.save()
  c.scale(149*cos+78*sin,10+10*sin)
  c.fillStyle=shadow
  c.fillRect(-1,-1,2,2)
  c.restore()
  c.save()
  c.translate(...point(300,217,0))
  c.transform(cos,pitch*sin,-sin,pitch*cos,0,0)
  c.fillStyle='#10131688'
  c.beginPath()
  c.roundRect(-114,-58,228,116,23)
  c.fill()
  c.restore()

  // Expose the tread behind the body as the front axle comes into view.
  for(const z of [-48,48]){
    const [x,y]=point(480,220,z)
    const w=15*cos+8*sin
    c.save()
    c.beginPath()
    c.roundRect(x-w,y-19,2*w,19,[0,0,2+11*cos,2+11*cos])
    c.clip()
    c.drawImage(front,z>0?24:487,417,54,46,x-w,y-19,2*w,19)
    c.restore()
  }
  const widthAt=y=>55-Math.max(0,81-y)*19/71
  const profile=(x,y)=>[...point(x,y,widthAt(y)),x,y]
  if(cos>.0001){
    c.save()
    c.translate(...point(0,0,55))
    c.transform(.4*cos,.4*pitch*sin,0,.4,0,0)
    c.beginPath()
    c.moveTo(0,80)
    for(const [x,y] of sections.slice(3))c.lineTo(x+2,y)
    c.lineTo(539,220);c.lineTo(0,220);c.clip()
    c.drawImage(side,0,0)
    for(const x of [121,480]){
      c.save()
      c.translate(x,178)
      c.beginPath()
      c.arc(0,0,31,0,Math.PI*2)
      c.clip()
      c.rotate(axleDistance/17)
      c.drawImage(side,-x,-178)
      c.restore()
    }
    c.restore()
    quad(side,profile(0,0),profile(313,0),profile(468,82),profile(0,82))
    quad(side,profile(312,0),profile(355,0),profile(479,82),profile(465,82))
  }
  const roof=(x,y,z,u,v)=>[...point(x,y,z),u,v]
  for(const k of [1,-1]){
    const near=roof(214,17,36*k,276-79*k,49),far=roof(316,10,36*k,276-79*k,57)
    const top=roof(188,12,0,276,49),base=roof(318,9,0,276,57)
    if(k>0)quad(front,near,top,base,far)
    else quad(front,top,near,far,base)
    const [x,y]=point(402,76,51*k)
    c.drawImage(front,k>0?3:506,152,55,42,x-(k>0?14:1)*sin,y-10,15*sin,11)
  }
  let prev
  for(const [x,y,left,v,w,round] of sections){
    const row=[1,.76,0,-.76,-1].map(k=>{
      const bulge=Math.abs(k)===1?0:Math.abs(k)===.76?round:round*1.23
      return [...point(x+bulge,y,w*k),282-k*(282-left),v]
    })
    if(prev)for(let i=0;i<4;i++)quad(front,prev[i],prev[i+1],row[i+1],row[i])
    prev=row
  }
}
