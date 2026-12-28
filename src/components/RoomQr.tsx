import {useEffect,useState} from 'react';
import QRCode from 'qrcode';

export function RoomQr({url}:{url:string}){
  const [image,setImage]=useState(''),[failed,setFailed]=useState(false);
  useEffect(()=>{
    let active=true;setImage('');setFailed(false);
    QRCode.toDataURL(url,{width:320,margin:4,errorCorrectionLevel:'M',color:{dark:'#000000',light:'#ffffff'}})
      .then(value=>{if(active)setImage(value);})
      .catch(()=>{if(active)setFailed(true);});
    return()=>{active=false;};
  },[url]);
  return <div className="room-qr">{image?<img src={image} alt="Scan this QR code to join the classroom" width={180} height={180}/>:<p role="status">{failed?'QR code unavailable. Use the room code or join link.':'Generating QR code…'}</p>}<span>Scan to join</span></div>;
}
