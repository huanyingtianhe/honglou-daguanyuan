// Share the same music loop between hero selection and battle.
const gameAudio=(()=>{
  let audio,master,noise,enabled=localStorage.getItem('garden-audio')!=='off'
  const button=document.querySelector('#sound')
  const volume=document.querySelector('#musicVolume')
  volume.value=localStorage.getItem('garden-music-volume')??'50'
  let musicBus,track,loading,source,startedAt,offset=0,musicWanted=false
  function setVolume(){
    document.querySelector('#musicLevel output').textContent=volume.value+'%'
    if(source){
      musicBus.gain.cancelScheduledValues(audio.currentTime)
      musicBus.gain.setTargetAtTime(Number(volume.value)*.0028,audio.currentTime,.06)
    }
  }
  setVolume()
  volume.oninput=()=>{
    localStorage.setItem('garden-music-volume',volume.value)
    setVolume()
  }
  function syncMusic(){
    if(!musicWanted||!enabled||!audio){
      if(source){
        const now=audio.currentTime
        offset=(now-startedAt)%track.duration
        musicBus.gain.cancelScheduledValues(now)
        musicBus.gain.setTargetAtTime(0,now,.045)
        source.stop(now+.25)
        source=null
      }
      return
    }
    if(source)return
    if(!track){
      if(!loading)loading=fetch('assets/moba-rally.mp3')
        .then(response=>response.arrayBuffer())
        .then(bytes=>audio.decodeAudioData(bytes))
        .then(buffer=>{track=buffer;syncMusic()})
        .catch(error=>{loading=null;console.warn('战斗音乐加载失败',error)})
      return
    }
    source=audio.createBufferSource()
    source.buffer=track
    source.loop=true
    musicBus=audio.createGain()
    musicBus.gain.value=0
    source.connect(musicBus).connect(master)
    startedAt=audio.currentTime-offset
    source.start(0,offset)
    setVolume()
  }
  function music(playing){
    musicWanted=playing
    syncMusic()
  }
  function display(){
    const rosterSound=document.querySelector('#rosterSound')
    rosterSound.textContent=!enabled?'声音关':audio?.state==='suspended'?'开启声音':'声音开'
    rosterSound.setAttribute('aria-pressed',String(enabled&&audio?.state==='running'))
    button.setAttribute('aria-label',enabled?'关闭全部声音':'开启全部声音')
    button.setAttribute('aria-pressed',String(enabled))
    document.querySelector('#waves').setAttribute('d',enabled?'M15 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m-6 0 6-6')
  }
  function enable(){
    if(!enabled||!window.AudioContext)return
    if(!audio){
      audio=new AudioContext()
      audio.onstatechange=display
      display()
      master=audio.createGain()
      master.gain.value=.3
      const limiter=audio.createDynamicsCompressor()
      limiter.threshold.value=-14
      limiter.ratio.value=5
      limiter.attack.value=.004
      limiter.release.value=.15
      master.connect(limiter).connect(audio.destination)
      noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate)
      const samples=noise.getChannelData(0)
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
    }
    if(audio.state==='suspended')audio.resume().catch(()=>display())
  }
  function note(f,end,duration,delay,level,wave='sine'){
    const start=audio.currentTime+delay
    const osc=audio.createOscillator(),amp=audio.createGain()
    osc.type=wave
    osc.frequency.setValueAtTime(f,start)
    osc.frequency.exponentialRampToValueAtTime(end,start+duration)
    amp.gain.setValueAtTime(0,start)
    amp.gain.linearRampToValueAtTime(level,start+.012)
    amp.gain.exponentialRampToValueAtTime(.0001,start+duration)
    osc.connect(amp).connect(master)
    osc.start(start);osc.stop(start+duration)
  }
  // Reuse one noise buffer, moving the filter for cloth, water and air.
  function sweep(from,to,duration,delay,volume,attack=.008){
    const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),amp=audio.createGain()
    const t=audio.currentTime+delay
    source.buffer=noise
    filter.type='bandpass'
    filter.Q.value=.85
    filter.frequency.setValueAtTime(from,t)
    filter.frequency.exponentialRampToValueAtTime(to,t+duration)
    amp.gain.setValueAtTime(0,t)
    amp.gain.linearRampToValueAtTime(volume,t+attack)
    amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
    source.connect(filter).connect(amp).connect(master)
    source.start(t,Math.random()*(1-duration),duration)
  }
  const audible=()=>enabled&&audio?.state==='running'
  function step(surface,left){
    if(!audible())return
    const pitch=(left?.95:1.05)*(.95+Math.random()*.1)
    const volume=.85+Math.random()*.25
    if(surface==='water'){
      sweep(950,4500,.25,0,.22*volume)
      sweep(3400,1100,.19,.052,.11)
      note(370*pitch,760*pitch,.095,.03,.052)
    }else if(surface==='grass'){
      sweep(1900,4600,.19,0,.12*volume,.03)
      sweep(3500,850,.12,.046,.09)
    }else if(surface==='soil'){
      sweep(610,200,.15,0,.31*volume)
      sweep(2800,780,.135,.014,.115)
    }else{
      sweep(1550*pitch,520,.085,0,.23*volume)
      note(590*pitch,340*pitch,.065,.019,.052,'triangle')
    }
    note(155*pitch,68,.105,0,.095*volume)
  }
  function skill(id){
    if(!audible())return
    if(source){
      const now=audio.currentTime,level=Number(volume.value)*.0028
      musicBus.gain.cancelScheduledValues(now)
      musicBus.gain.setTargetAtTime(level*.58,now,.025)
      musicBus.gain.setTargetAtTime(level,now+.29,.16)
    }
    const chime=(tones,gain=.13,spacing=.075)=>{
      tones.forEach((hz,i)=>{
        note(hz*1.012,hz,.53,i*spacing,gain)
        note(hz*2.01,hz*2,.21,i*spacing,gain*.26)
      })
    }
    const slam=(hz,delay=0)=>{
      note(hz,47,.36,delay,.39,'triangle')
      sweep(1750,130,.29,delay,.42)
    }
    switch(id){
      case 0: sweep(380,2200,.31,0,.26);chime([523,784,659]);break
      case 1: sweep(2200,700,.62,0,.12,.12);chime([659,523,392],.14,.12);break
      case 2: chime([392,523,587,784,1047],.16,.104);break
      case 3:
        sweep(4900,1800,.73,0,.16,.09)
        for(let i=0;i<8;i++){
          const hz=[988,784,659,587][i%4]
          note(hz*.69,hz,.14,i*.065,.094-i*.006)
          sweep(2350,4800,.09,i*.065,.065)
        }
        break
      case 4: sweep(240,1850,.58,0,.22,.16);chime([294,440,587,880],.16,.11);break
      case 5:
        sweep(410,3200,.63,0,.31,.18)
        sweep(2700,280,.62,.18,.18)
        chime([1175,988,784,659,587,392],.14,.083)
        break
      case 6: chime([988,1319],.1,.115);sweep(800,3600,.28,0,.12);break
      case 7: chime([523,659,784,1047],.14,.095);break
      case 8: slam(176);chime([880,1320,1760],.12,.035);break
      case 9: sweep(3200,550,.19,0,.25);chime([392,587],.17);break
      case 10: sweep(390,2200,.47,0,.32,.09);note(220,440,.36,0,.14);break
      case 11: slam(170);slam(190,.2);slam(220,.4);break
      case 12: sweep(5300,1200,.35,0,.26);chime([1568,1175,1760,988],.12,.041);break
      case 13: chime([587,740,880],.16);sweep(700,2300,.55,0,.14,.13);break
      case 14: note(294,147,.9,0,.21);chime([880,740,587,440],.14,.13);break
      case 15: sweep(300,2100,.17,0,.32);slam(235,.04);break
      case 16: note(180,360,.28,0,.18);chime([330,494,659]);break
      case 17: slam(245);slam(120,.14);sweep(570,90,.77,0,.51,.08);break
    }
  }
  const melodies={
    start:[392,494,587,784],dragon:[196,294,392,587],
    kill:[740,988],death:[392,294,196],win:[392,494,587,784,988,1175],
    lose:[440,392,330,262,196],wave:[587,784],on:[659,880]
  }
  function play(name){
    if(!audio||!enabled||audio.state==='closed')return
    if(name==='shot')return sweep(620,2400,.18,0,.21,.028)
    if(name==='impact')return sweep(1950,280,.13,0,.24)
    if(name==='hit'){
      sweep(1100,140,.15,0,.32)
      return note(210,70,.16,0,.22,'triangle')
    }
    if(name==='tower'){
      note(146,38,.92,0,.48,'triangle')
      note(98,30,.7,.14,.4)
      note(240,46,.48,.08,.24,'triangle')
      return
    }
    const spacing=['win','lose','death'].includes(name)?.18:.078
    melodies[name].forEach((hz,i)=>{
      note(hz,hz,.56,i*spacing,.25)
      note(hz*2,hz*2,.24,i*spacing,.065)
    })
  }
  document.querySelector('#rosterSound').onclick=e=>{
    e.stopPropagation()
    if(enabled&&audio?.state==='suspended')enable()
    else button.click()
  }
  button.onclick=()=>{
    enabled=!enabled
    localStorage.setItem('garden-audio',enabled?'on':'off')
    display();enable()
    syncMusic()
    if(master)master.gain.setTargetAtTime(enabled?.3:0,audio.currentTime,.01)
    play('on')
  }
  display()
  return {enable,play,step,skill,music}
})()
