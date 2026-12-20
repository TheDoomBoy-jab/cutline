export function volumeGain(value, fallback=1) {
  const n=Number(value);
  return Number.isFinite(n)?Math.min(2,Math.max(0,n)):fallback;
}
export function volumePercent(value) {return `${Number((volumeGain(value)*100).toFixed(1))}%`;}

/** HTML media volume stops at 1. GainNodes make above-original preview possible,
 * but a MediaElementSource plays the element's sound through Web Audio, whose
 * output delay the browser does not compensate for, so speech lands behind the
 * picture (worse on Bluetooth, and an element cannot be unrouted once routed).
 * So elements stay on plain HTML volume until someone asks for more than 100%. */
export function createPreviewVolume(Context=globalThis.AudioContext || globalThis.webkitAudioContext) {
  let context;
  const channels=new Map();
  function set(element,value) {
    if(!element)return;
    const gain=volumeGain(value);
    let channel=channels.get(element);
    if(!channel&&(gain<=1||!Context)){element.volume=Math.min(1,gain);return;}
    context ||= new Context({latencyHint:'interactive'});
    if(!channel){
      const source=context.createMediaElementSource(element), node=context.createGain();
      source.connect(node);node.connect(context.destination);
      channel={source,node};channels.set(element,channel);
    }
    element.volume=1;
    channel.node.gain.setTargetAtTime(gain,context.currentTime,.015);
    if(context.state==='suspended')context.resume().catch(()=>{});
  }
  return {set,resume(){if(context?.state==='suspended')context.resume().catch(()=>{});},
    remove(element){const channel=channels.get(element);if(channel){channel.source.disconnect();channel.node.disconnect();channels.delete(element);}}};
}
