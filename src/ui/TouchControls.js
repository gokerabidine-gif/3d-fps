// Touch-first overlay controls for Android and other pointer-coarse devices.
const BUTTONS = [
  ['aim','Mouse2','ADS'], ['fire','Mouse0','FIRE'], ['jump','Space','JUMP'],
  ['sprint','ShiftLeft','RUN'], ['crouch','KeyC','SLIDE'], ['reload','KeyR','RELOAD'],
  ['grenade','KeyG','FRAG'], ['swap','Digit2','SWAP'],
];

export class TouchControls {
  constructor(game, enabled = true) {
    this.game = game; this.input = game.input; this.active = false; this.enabled = enabled;
    this.root = document.createElement('div'); this.root.id = 'touchControls';
    this.root.innerHTML = `
      <div class="tc-look" aria-hidden="true"></div>
      <div class="tc-stick"><div class="tc-knob"></div></div>
      <div class="tc-actions">${BUTTONS.map(([id,,label]) => `<button class="tc-btn tc-${id}" data-control="${id}" type="button">${label}</button>`).join('')}</div>`;
    document.body.appendChild(this.root);
    this.stick = this.root.querySelector('.tc-stick');
    this.knob = this.root.querySelector('.tc-knob');
    this.look = this.root.querySelector('.tc-look');
    this.stickPointer = null; this.lookPointer = null; this.lastLook = null;
    this._bindStick(); this._bindLook(); this._bindButtons();
  }

  _bindStick() {
    this.stick.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      if (this.stickPointer !== null) return;
      this.stickPointer = e.pointerId; this.stick.setPointerCapture(e.pointerId); this._moveStick(e);
    });
    this.stick.addEventListener('pointermove', e => { if (e.pointerId === this.stickPointer) this._moveStick(e); });
    const end = e => { if (e.pointerId !== this.stickPointer) return; this.stickPointer = null; this._setMove(0,0); this.knob.style.transform='translate(0,0)'; };
    this.stick.addEventListener('pointerup', end); this.stick.addEventListener('pointercancel', end);
  }
  _moveStick(e) {
    const r=this.stick.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
    let x=(e.clientX-cx)/(r.width*.34), y=(cy-e.clientY)/(r.height*.34);
    const d=Math.hypot(x,y); if(d>1){x/=d;y/=d;}
    this.knob.style.transform=`translate(${x*r.width*.34}px,${-y*r.height*.34}px)`;
    const dz=.18; x=Math.abs(x)<dz?0:x; y=Math.abs(y)<dz?0:y;
    this._setMove(x,y);
  }
  _setMove(x,y) {
    this.input.setVirtual('KeyA',x<-.25); this.input.setVirtual('KeyD',x>.25);
    this.input.setVirtual('KeyW',y>.25); this.input.setVirtual('KeyS',y<-.25);
  }
  _bindLook() {
    this.look.addEventListener('pointerdown',e=>{
      if(e.target.closest('.tc-btn')) return;
      e.preventDefault(); this.lookPointer=e.pointerId; this.lastLook={x:e.clientX,y:e.clientY};
      this.look.setPointerCapture(e.pointerId);
    });
    this.look.addEventListener('pointermove',e=>{
      if(e.pointerId!==this.lookPointer||!this.lastLook)return;
      const dx=e.clientX-this.lastLook.x,dy=e.clientY-this.lastLook.y;
      this.lastLook={x:e.clientX,y:e.clientY};
      this.input.addLook(dx*3.2,dy*3.2);
    });
    const end=e=>{if(e.pointerId===this.lookPointer){this.lookPointer=null;this.lastLook=null;}};
    this.look.addEventListener('pointerup',end); this.look.addEventListener('pointercancel',end);
  }
  _bindButtons() {
    for(const btn of this.root.querySelectorAll('.tc-btn')){
      const id=btn.dataset.control, def=BUTTONS.find(x=>x[0]===id);
      const code=def?.[1]; if(!code)continue;
      btn.addEventListener('pointerdown',e=>{
        e.preventDefault();e.stopPropagation();btn.setPointerCapture(e.pointerId);
        if(id==='swap'){this.swapCode=this.game.slot===0?'Digit2':'Digit1';this.input.setVirtual(this.swapCode,true);return;}
        this.input.setVirtual(code,true);
      });
      const end=e=>{
        if(id==='swap'){this.input.setVirtual(this.swapCode||'Digit2',false);return;}
        this.input.setVirtual(code,false);
      };
      btn.addEventListener('pointerup',end);btn.addEventListener('pointercancel',end);
    }
  }
  update() {
    const show=this.enabled&&this.game.started&&!this.game.paused&&!!this.game.player?.alive;
    this.root.classList.toggle('visible',show);
    if(!show&&this.active){this.input.clear();this.active=false;}
    if(show)this.active=true;
  }
}
