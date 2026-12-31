import {createCast} from './cast-art.mjs';

// Share the game's renderer and actor mesh. A close-up owns only its camera,
// props and cast, and must restore the original scene on every exit path.
export function closeUp({pc,app,world,Geometry,material},name,build,first){
  const set=new pc.Entity(name,app),camera=new pc.Entity(name+' camera',app);
  app.root.addChild(set);set.addChild(camera);
  camera.addComponent('camera',{nearClip:.1,farClip:22,clearColor:new pc.Color(.076,.115,.18),fov:42});
  function prop(label,draw){
    const mesh=new Geometry();
    draw(mesh);
    const item=new pc.Entity(label,app);
    set.addChild(item);
    mesh.render(pc,app,item,label,material);
    return item;
  }
  prop(name+' set',build);
  const cast=createCast(pc,app,set,material,Geometry);
  const model={id:'mannequin',kind:'player',pose:'idle',variant:0,x:0,y:.04,z:0,heading:-.19,
    outfit:first,emotion:'neutral',emotionAge:1,jumpAge:0,jumpY:0,landingAge:8,speed:0};
  const eye={x:0,z:3.7};
  const canvas=app.graphicsDevice.canvas;
  let closed=false;
  world.setVisible(false);
  return {
    prop,camera,model,eye,canvas,
    render(t){
      if(closed)return;
      cast.update([model],t,eye);
      app.renderNextFrame=true;
    },
    dispose(){
      if(closed)return;
      closed=true;
      cast.destroy();
      set.destroy();
      world.setVisible(true);
      app.renderNextFrame=true;
    }
  };
}
