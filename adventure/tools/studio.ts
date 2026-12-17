import * as T from 'three';
import type {Actors} from '../src/actors';
import type {Hero} from '../src/vooo';
import type {Game} from '../src/game';
import type {Light} from '../src/light';
import type {Wilds} from '../src/grove';
import {find} from '../src/places';
import {sites} from '../src/land';
import {melodica} from '../src/vooo';

export function studio(actors:Actors,game:Game,hero:Hero,light:Light,wilds:Wilds,renderer:T.WebGLRenderer,ui:HTMLElement){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.04,350);
  scene.background=new T.Color(0x305661);
  const sun=new T.DirectionalLight(0xffe6ad,3.5);sun.position.set(-4,6,3);
  const rim=new T.DirectionalLight(0xaaddff,2.9);rim.position.set(1,1,-4);
  scene.add(new T.HemisphereLight(0xe4f0ff,0xffc690,1.81),sun,rim);
  const prop=(k:'bramble'|'chest'|'tablet'|'seal')=>actors.props.get(find(sites[0],k))!;
  function object(id:string){
    if(id==='vooo')return hero.root;
    if(id==='pip')return hero.pip.g;
    if(id==='melodica')return melodica();
    if(id==='tree')return wilds.islands[0];
    if(['bramble','chest','tablet','seal'].includes(id))return prop(id as 'chest');
    const i=game.fight.all.findIndex(e=>id==='boss'+e.s.id&&e.boss||id===e.kind&&!e.boss);
    if(i<0)throw Error('Unknown cast member '+id);
    return actors.cast[i].g
  }
  return (name:string,turn=0)=>{
    camera.position.y=6;light.update(camera,new T.Vector3(),1,10,0,0,0);
    ui.innerHTML='';ui.className='';
    game.player.warp({x:0,z:0},0,0);
    game.player.items=['slingshot','shield','windBoots'];
    hero.update(game.player,1,1,false);hero.pip.g.rotation.y=0;
    const g=object(name).clone();g.rotation.y=turn;g.position.set(0,0,0);
    g.visible=true;scene.add(g);g.updateMatrixWorld(true);
    const bounds=new T.Box3();g.traverseVisible(o=>{if(o instanceof T.Mesh){o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox!.clone().applyMatrix4(o.matrixWorld))}});const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    const d=Math.max(size.y,size.x/camera.aspect)*1.75+size.z*.51;
    camera.position.copy(center).add(new T.Vector3(0,d*.084,d));camera.lookAt(center);
    renderer.render(scene,camera);scene.remove(g);
    return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}
  }
}
