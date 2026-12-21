import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'

const clamp = THREE.MathUtils.clamp
const smooth = (a,b,x) => { const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t) }
const rand = (seed) => { let s=seed>>>0; return () => { s=(s*1664525+1013904223)>>>0; return s/4294967296 } }
const params = new URLSearchParams(location.search)
const REEL = params.has('reel')
const CODE = params.has('code')
const QUALITY = params.get('q') || 'high'
const FLOWER_COUNT = QUALITY==='low' ? 420 : QUALITY==='medium' ? 680 : 950
const GRASS_COUNT = QUALITY==='low' ? 45000 : QUALITY==='medium' ? 100000 : 200000

function terrainY(x,z) {
  return Math.sin(x*.035)*1.6 + Math.cos(z*.027)*1.3 + Math.sin((x+z)*.018)*2.1 + Math.sin(x*.09+z*.04)*.25
}
function makeFlowerData() {
  const R=rand(4242), rows=[]
  const palette=['#f7a6b5','#f6d28c','#f4f0e8','#c6a6d9','#e66d78','#f5a8d1','#f7c45b','#e7a1a0']
  for(let i=0;i<FLOWER_COUNT;i++){
    const a=R()*Math.PI*2, radius=2+Math.sqrt(R())*37
    const x=Math.cos(a)*radius, z=Math.sin(a)*radius
    const scale=.62+R()*.75
    rows.push({x,y:terrainY(x,z),z,scale,color:palette[Math.floor(R()*palette.length)],phase:R()*Math.PI*2,kind:i%8})
  }
  return rows
}

function Terrain({night}) {
  const geometry=useMemo(()=>{
    const g=new THREE.PlaneGeometry(150,150,180,180); g.rotateX(-Math.PI/2)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++) p.setY(i,terrainY(p.getX(i),p.getZ(i)))
    g.computeVertexNormals(); return g
  },[])
  return <mesh geometry={geometry} receiveShadow>
    <meshStandardMaterial color={night?'#1d3029':'#66834d'} roughness={1} />
  </mesh>
}

function Grass({count,night}) {
  const ref=useRef()
  const geometry=useMemo(()=>new THREE.ConeGeometry(.035,.7,3),[])
  useEffect(()=>{
    if(!ref.current)return
    const R=rand(55), dummy=new THREE.Object3D()
    for(let i=0;i<count;i++){
      const a=R()*Math.PI*2, r=Math.sqrt(R())*58, x=Math.cos(a)*r, z=Math.sin(a)*r
      dummy.position.set(x,terrainY(x,z)+.32,z)
      dummy.rotation.set((R()-.5)*.18,R()*Math.PI,(R()-.5)*.2)
      const s=.45+R()*.9; dummy.scale.set(.65+R()*.5,s,.65+R()*.5)
      dummy.updateMatrix(); ref.current.setMatrixAt(i,dummy.matrix)
      ref.current.setColorAt(i,new THREE.Color().setHSL(.23+R()*.08,.28+R()*.3,night?.16+R()*.08:.25+R()*.2))
    }
    ref.current.instanceMatrix.needsUpdate=true
    if(ref.current.instanceColor)ref.current.instanceColor.needsUpdate=true
  },[count,night,geometry])
  return <instancedMesh ref={ref} args={[geometry,undefined,count]} castShadow receiveShadow frustumCulled={false}><meshStandardMaterial vertexColors roughness={1}/></instancedMesh>
}

function Flowers({onPick,night}) {
  const data=useMemo(makeFlowerData,[])
  const heads=useRef(), stems=useRef(), cores=useRef()
  const petalGeo=useMemo(()=>new THREE.SphereGeometry(.12,8,6),[])
  const stemGeo=useMemo(()=>new THREE.CylinderGeometry(.018,.028,.65,5),[])
  const coreGeo=useMemo(()=>new THREE.SphereGeometry(.35,7,6),[])
  const dummy=useMemo(()=>new THREE.Object3D(),[])
  useEffect(()=>{
    if(!heads.current||!stems.current||!cores.current)return
    data.forEach((f,i)=>{
      dummy.position.set(f.x,f.y+.62*f.scale,f.z); dummy.scale.set(f.scale, f.scale*.58, f.scale*.8); dummy.rotation.set(.1,f.phase,.15); dummy.updateMatrix(); heads.current.setMatrixAt(i,dummy.matrix)
      dummy.position.set(f.x,f.y+.29*f.scale,f.z); dummy.scale.set(1,f.scale,1); dummy.rotation.set(0,0,(f.phase%1-.5)*.18); dummy.updateMatrix(); stems.current.setMatrixAt(i,dummy.matrix)
      heads.current.setColorAt(i,new THREE.Color(f.color))
      stems.current.setColorAt(i,new THREE.Color(night?'#45613a':'#567a3e'))
      dummy.position.set(f.x,f.y+.62*f.scale,f.z); dummy.scale.setScalar(f.scale*.16); dummy.rotation.set(0,0,0); dummy.updateMatrix(); cores.current.setMatrixAt(i,dummy.matrix)
      cores.current.setColorAt(i,new THREE.Color(night?'#ffe6a0':'#d7a84c'))
    })
    heads.current.instanceMatrix.needsUpdate=true; stems.current.instanceMatrix.needsUpdate=true; cores.current.instanceMatrix.needsUpdate=true
    if(heads.current.instanceColor)heads.current.instanceColor.needsUpdate=true
    if(stems.current.instanceColor)stems.current.instanceColor.needsUpdate=true
    if(cores.current.instanceColor)cores.current.instanceColor.needsUpdate=true
  },[data,night,dummy])
  return <group>
    <instancedMesh ref={stems} args={[stemGeo,undefined,data.length]}><meshStandardMaterial vertexColors roughness={.9}/></instancedMesh>
    <instancedMesh ref={heads} args={[petalGeo,undefined,data.length]} onClick={(e)=>{e.stopPropagation();if(e.instanceId!=null){const f=data[e.instanceId];onPick({name:['Rose','Peony','Tulip','Ranunculus','Marigold','Lotus','Lavender','Mogra'][f.kind],latin:['Rosa','Paeonia','Tulipa','Ranunculus','Tagetes','Nelumbo','Lavandula','Jasminum'][f.kind],position:[f.x,f.y+.62*f.scale,f.z]})}}}>
      <meshStandardMaterial vertexColors roughness={.48} emissive={night?'#552b4c':'#000000'} emissiveIntensity={night?.45:0}/>
    </instancedMesh>
    <instancedMesh ref={cores} args={[coreGeo,undefined,data.length]}><meshStandardMaterial vertexColors emissive={night?'#8a5b32':'#000000'} emissiveIntensity={night?.55:0}/></instancedMesh>
  </group>
}
function FlowerCore({f,night}) {
  return <mesh position={[f.x,f.y+.62*f.scale,f.z]} scale={f.scale*.16}>
    <sphereGeometry args={[.35,7,6]}/><meshStandardMaterial color={night?'#ffe6a0':'#d7a84c'} emissive={night?'#ffb75e':'#000'} emissiveIntensity={night?.9:0}/>
  </mesh>
}

function Fireflies({nightRef}) {
  const ref=useRef()
  const count=QUALITY==='low'?250:QUALITY==='medium'?700:1400
  const points=useMemo(()=>{const R=rand(77),a=[];for(let i=0;i<count;i++){const t=R()*Math.PI*2,r=R()*44;a.push([Math.cos(t)*r,terrainY(Math.cos(t)*r,Math.sin(t)*r)+.3+R()*2.2,Math.sin(t)*r,R()*6])}return a},[count])
  useFrame(({clock})=>{if(!ref.current)return;const t=clock.elapsedTime;const p=ref.current.geometry.attributes.position;for(let i=0;i<count;i++){const a=points[i];p.setXYZ(i,a[0]+Math.sin(t*.4+a[3])*0.55,a[1]+Math.sin(t*.7+a[3])*0.25,a[2]+Math.cos(t*.35+a[3])*0.55)}p.needsUpdate=true;ref.current.material.opacity=nightRef.current>.5?.9:0})
  return <points ref={ref}><bufferGeometry><bufferAttribute attach="attributes-position" count={count} array={new Float32Array(points.flatMap(p=>p.slice(0,3)))} itemSize={3}/></bufferGeometry><pointsMaterial color="#ffe39a" size={.12} transparent opacity={0} depthWrite={false} sizeAttenuation blending={THREE.AdditiveBlending}/></points>
}

function MoonAndStars({nightRef}) {
  const starsMat=useRef()
  const moonMat=useRef()
  const stars=useMemo(()=>{const R=rand(991),a=[];for(let i=0;i<700;i++){const u=R()*Math.PI*2,v=R()*Math.PI*.48;a.push([Math.cos(u)*Math.cos(v)*85,Math.sin(v)*85+12,Math.sin(u)*Math.cos(v)*85])}return new Float32Array(a.flat())},[])
  useFrame(()=>{const opacity=nightRef.current>.5?1:0;if(starsMat.current)starsMat.current.opacity=opacity;if(moonMat.current)moonMat.current.opacity=opacity})
  return <group>
    <points><bufferGeometry><bufferAttribute attach="attributes-position" count={700} array={stars} itemSize={3}/></bufferGeometry><pointsMaterial ref={starsMat} color="#e7edff" size={.12} transparent opacity={0}/></points>
    <mesh position={[25,31,-48]}><sphereGeometry args={[4,32,32]}/><meshBasicMaterial ref={moonMat} color="#fff0c7" transparent opacity={0}/></mesh>
  </group>
}

function Butterflies() {
  const group=useRef()
  useFrame(({clock})=>{if(!group.current)return;group.current.children.forEach((b,i)=>{const t=clock.elapsedTime*.7+i*1.7;b.position.set(Math.sin(t*1.1+i)*7,2.5+Math.sin(t*2+i)*1.3,Math.cos(t+i)*8);b.rotation.y=t})})
  return <group ref={group}>{Array.from({length:24},(_,i)=><group key={i}><mesh><sphereGeometry args={[.055,6,6]}/><meshBasicMaterial color="#49352c"/></mesh><mesh position={[-.13,0,0]} scale={[1,.65,.1]}><circleGeometry args={[.14,8]}/><meshBasicMaterial color={i%2?'#f5b5c7':'#f7d28b'} side={THREE.DoubleSide}/></mesh><mesh position={[.13,0,0]} scale={[1,.65,.1]}><circleGeometry args={[.14,8]}/><meshBasicMaterial color={i%2?'#f5b5c7':'#f7d28b'} side={THREE.DoubleSide}/></mesh></group>)}</group>
}

function Rabbits() {
  return <group>{[-12,8,19].map((x,i)=><group key={i} position={[x,terrainY(x,12),12]} scale={.65}>
    <mesh position={[0,.3,0]}><sphereGeometry args={[.32,12,10]}/><meshStandardMaterial color="#d8d0c2"/></mesh>
    <mesh position={[0,.62,.15]}><sphereGeometry args={[.22,12,10]}/><meshStandardMaterial color="#e9dfd2"/></mesh>
    {[ -.12,.12 ].map((z,j)=><mesh key={j} position={[j?.12:-.12,.96,.12]} rotation={[0,0,j?.12:-.12]}><capsuleGeometry args={[.055,.38,4,7]}/><meshStandardMaterial color="#e9dfd2"/></mesh>)}
  </group>)}</group>
}

function Sky({night}) {
  const color=night?'#111a35':'#f6bd88'
  return <><color attach="background" args={[color]}/><fog attach="fog" args={[color,35,115]}/></>
}

function GardenWorld({night,onPick,scrollRef,reelTime,focusRef}) {
  const {camera,scene}=useThree()
  const sun=useRef()
  const focus=useRef(null)
  useFrame(({clock},dt)=>{
    const t=REEL?reelTime.current:clock.elapsedTime
    const n=REEL?smooth(10,14,t):smooth(150,210,(t%240))
    const dusk=REEL?smooth(5.5,10,t)*(1-smooth(10.5,13.5,t)):smooth(125,165,t%240)*(1-n)
    night.current=n
    const bg=new THREE.Color('#f6bd88').lerp(new THREE.Color('#111a35'),n).lerp(new THREE.Color('#c87868'),dusk)
    scene.background=bg; if(scene.fog)scene.fog.color.copy(bg)
    if(sun.current){sun.current.intensity=2.2*(1-n*.85);sun.current.color.set('#ffd2a1').lerp(new THREE.Color('#a9c5ff'),n)}
    const p=scrollRef.current
    const target=new THREE.Vector3(Math.sin(p*4)*18,2.5+Math.sin(p*5)*1.2,28-p*85)
    if(REEL){const k=t/20;target.set(Math.sin(k*2.4)*10,2.3+Math.sin(k*5)*2,22-k*65)}
    if(focusRef.current){target.lerp(new THREE.Vector3(...focusRef.current.position).add(new THREE.Vector3(0,.7,2)),.08)}
    camera.position.lerp(target,1-Math.pow(.001,dt))
    camera.lookAt(target.x+Math.sin(p*2)*2, target.y-.3, target.z-9)
  })
  return <><Sky night={night.current>.5}/><ambientLight intensity={night.current>.5?.22:.72}/><directionalLight ref={sun} position={[-18,28,10]} intensity={2.2} castShadow shadow-mapSize={[1024,1024]}/><Terrain night={night.current>.5}/><Grass count={GRASS_COUNT} night={night.current>.5}/><Flowers onPick={(f)=>{focus.current=f;onPick(f)}} night={night.current>.5}/><Butterflies/><Rabbits/><Fireflies nightRef={night}/><MoonAndStars nightRef={night}/></>
}

function ReelText({time}) {
  const [typed,setTyped]=useState('')
  const words='for you'
  useEffect(()=>{if(time<15.2){setTyped('');return}const n=Math.min(words.length,Math.floor((time-15.2)*2.2));setTyped(words.slice(0,n))},[time])
  return <div className="reel-copy">
    {time<5.5&&<div className="intro-copy"><small>POV</small><h1>she loves flowers…</h1><p>so I made her a garden<br/>that never wilts</p></div>}
    {time>15.2&&<div className="written">{typed}</div>}
    <div className="watermark">a little world, made with love</div>
  </div>
}

function CodePanel({time}) {
  const snippets=[
    ['camera.js','// a little flight into the valley\nconst camera = follow(path);\n camera.lookAt(the flowers);'],
    ['meadow.js','// let the meadow breathe\nfor (const blade of grass) {\n  blade.sway = wind * noise;\n}'],
    ['flowers.glsl','// every bloom has a little twin\nvec3 day = petal.rgb * sunlight;\nvec3 night = petal.rgb * moonlight;\ncolor = mix(day, night, dusk);'],
    ['sky.glsl','// golden hour becomes blue hour\nsky = mix(sunset, midnight, night);\nstars.wake(); moon.rise();'],
    ['fireflies.js','// little lights find their way\nfireflies.gather("for you");\nhearts.glow();']
  ]
  const index=Math.min(4,Math.floor(time/4.2))
  const [name,code]=snippets[index]
  const [visible,setVisible]=useState('')
  useEffect(()=>{setVisible(code.slice(0,Math.floor(code.length*smooth(0,3.5,time%4.2))))},[code,time])
  return <div className="code-panel"><div className="editor-top"><i/><i/><i/><span>her-garden / {name}</span></div><div className="editor-tab">{snippets.map((s,i)=><span className={i===index?'active':''} key={s[0]}>{s[0]}</span>)}</div><pre>{visible}<b className="cursor"> </b></pre><footer><span>● LIVE</span><span>JavaScript / GLSL</span><span>made with care</span></footer></div>
}

function Experience({onPick}) {
  const scroll=useRef(0), night=useRef(0), reelTime=useRef(0), focusRef=useRef(null)
  const [time,setTime]=useState(0)
  useEffect(()=>{
    if(!REEL)return
    let raf, start=performance.now()
    const loop=()=>{const t=((performance.now()-start)/1000)%20;reelTime.current=t;setTime(t);raf=requestAnimationFrame(loop)}
    raf=requestAnimationFrame(loop);return()=>cancelAnimationFrame(raf)
  },[])
  useEffect(()=>{
    const wheel=e=>{if(REEL)return;e.preventDefault();scroll.current=clamp(scroll.current+e.deltaY*.00075,0,1)}
    const key=e=>{if(REEL)return;if(['ArrowDown','PageDown'].includes(e.key))scroll.current=clamp(scroll.current+.05,0,1);if(['ArrowUp','PageUp'].includes(e.key))scroll.current=clamp(scroll.current-.05,0,1)}
    window.addEventListener('wheel',wheel,{passive:false});window.addEventListener('keydown',key)
    let y=null;const start=e=>{y=e.touches[0].clientY};const move=e=>{if(y===null||REEL)return;scroll.current=clamp(scroll.current+(y-e.touches[0].clientY)*.001,0,1);y=e.touches[0].clientY}
    window.addEventListener('touchstart',start,{passive:true});window.addEventListener('touchmove',move,{passive:true})
    return()=>{window.removeEventListener('wheel',wheel);window.removeEventListener('keydown',key);window.removeEventListener('touchstart',start);window.removeEventListener('touchmove',move)}
  },[])
  const [sound,setSound]=useState(false),[focus,setFocus]=useState(null),[full,setFull]=useState(false)
  const audio=useRef(null)
  const toggleSound=()=>{if(!audio.current){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C(),master=c.createGain();master.gain.value=.025;master.connect(c.destination);const osc=c.createOscillator(),filter=c.createBiquadFilter();osc.type='sine';osc.frequency.value=110;filter.type='lowpass';filter.frequency.value=250;osc.connect(filter).connect(master);osc.start();audio.current={c,master}}const next=!sound;setSound(next);audio.current.master.gain.setTargetAtTime(next?.025:0,audio.current.c.currentTime,.4);if(next)audio.current.c.resume()}
  return <div className="experience">
    <Canvas shadows dpr={QUALITY==='low'?[1,1.25]:[1,1.75]} camera={{fov:55,near:.1,far:220,position:[0,5,28]}} gl={{antialias:true,powerPreference:'high-performance'}}>
      <Suspense fallback={null}><GardenWorld night={night} onPick={(f)=>{focusRef.current=f;setFocus(f)}} scrollRef={scroll} reelTime={reelTime} focusRef={focusRef}/></Suspense>
      <EffectComposer multisampling={0}><Bloom intensity={.48} luminanceThreshold={.78} mipmapBlur/><Vignette offset={.35} darkness={.38}/></EffectComposer>
    </Canvas>
    {!REEL&&<><header className="topbar"><div className="brand">Where flowers dream<span>Step into a world that blooms with life</span></div><div className="actions"><button onClick={toggleSound}>{sound?'♫ Sound on':'♫ Sound off'}</button><button onClick={()=>{if(!document.fullscreenElement){document.documentElement.requestFullscreen?.();setFull(true)}else{document.exitFullscreen?.();setFull(false)}}}>{full?'Exit full screen':'⛶'}</button></div></header>
      <div className="scroll-prompt"><span className="mouse"><i/></span>Scroll to wander · tap a flower</div>
      <div className="progress"><i style={{transform:`scaleY(${scroll.current})`}}/></div>
      {focus&&<div className="flower-card"><strong>{focus.name}</strong><em>{focus.latin}</em><button onClick={()=>{focusRef.current=null;setFocus(null)}}>Return to the path</button></div>}
    </>}
    {REEL&&<><ReelText time={time}/>{CODE&&<CodePanel time={time}/>}</>}
  </div>
}

export default function App() {
  const [selected,setSelected]=useState(null)
  return <Experience onPick={setSelected}/>
}