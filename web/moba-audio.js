// Short, locally synthesized cues. Audio starts only after a game gesture.
const gameAudio=(()=>{
  let audio,master,enabled=localStorage.getItem('garden-audio')!=='off'
  const button=document.querySelector('#sound')
  function display(){
    button.setAttribute('aria-label',enabled?'关闭音效':'开启音效')
    button.setAttribute('aria-pressed',String(enabled))
    document.querySelector('#waves').setAttribute('d',enabled?'M15 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m-6 0 6-6')
  }
  function enable(){
    if(!enabled||!window.AudioContext)return
    if(!audio){
      audio=new AudioContext()
      master=audio.createGain()
      master.gain.value=.3
      master.connect(audio.destination)
    }
    if(audio.state==='suspended')audio.resume()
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
  const melodies={
    start:[392,494,587,784],q:[988,740,494],e:[440,554,659,880],
    r:[659,784,988,1319,1568],dragon:[196,294,392,587],
    kill:[740,988],death:[392,294,196],win:[392,494,587,784,988,1175],
    lose:[440,392,330,262,196],wave:[587,784],on:[659,880]
  }
  function play(name){
    if(!audio||!enabled||audio.state==='closed')return
    if(name==='shot')return note(860,280,.15,0,.17,'triangle')
    if(name==='hit')return note(210,70,.13,0,.22,'triangle')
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
  button.onclick=()=>{
    enabled=!enabled
    localStorage.setItem('garden-audio',enabled?'on':'off')
    display();enable()
    if(master)master.gain.setTargetAtTime(enabled?.3:0,audio.currentTime,.01)
    play('on')
  }
  display()
  return {enable,play}
})()
