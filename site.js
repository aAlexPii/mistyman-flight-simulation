(() => {
  'use strict';
  const qs = (sel, scope=document) => scope.querySelector(sel);
  const all = (sel, scope=document) => [...scope.querySelectorAll(sel)];
  const icon = (id,cls='') => '<svg class="icon '+cls+'" aria-hidden="true"><use href="#i-'+id+'"/></svg>';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = (nodes,params) => {
    if (!reduced.matches && window.anime && nodes.length) anime.animate(nodes,params);
  };
  const topField=qs('.top-field'),menu=qs('.menu'),nav=qs('#nav'),hero=qs('.viewer');
  const feedback=qs('#status');
  function lock(value){
    const body=document.body;
    if(value) body.style.setProperty('--scrollbar', (innerWidth-document.documentElement.clientWidth)+'px');
    body.classList.toggle('lock', value);
  }
  function toggleMenu(on){
    nav.classList.toggle('open',on);
    menu.setAttribute('aria-expanded',String(on));
    menu.setAttribute('aria-label',on?'Close menu':'Open menu');
    qs('use',menu).setAttribute('href',on?'#i-close':'#i-menu');
    if(on) qs('a',nav).focus({preventScroll:true});
  }
  menu.addEventListener('click',()=>toggleMenu(!nav.classList.contains('open')));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && nav.classList.contains('open')){toggleMenu(false);menu.focus()}
  });
  document.addEventListener('click',e=>{
    if(!menu.contains(e.target) && nav.classList.contains('open'))toggleMenu(false);
  });
  qs('.mast').addEventListener('focusout',e=>{
    if(e.relatedTarget && !qs('.mast').contains(e.relatedTarget))toggleMenu(false)
  });
  matchMedia('(min-width:861px)').addEventListener('change',()=>toggleMenu(false));

  // Real lighting variants have different camera positions.
  const day=qs('.day'),night=qs('.night');
  let nightOn=false, request=0;
  function loadNight(){
    if(!night.src){
      night.srcset=night.dataset.srcset;
      night.src=night.dataset.src;
    }
  }
  qs('[data-setting=night]').addEventListener('pointerenter',loadNight,{once:true});
  async function changeSetting(dark){
    const latest=++request;
    if(dark){
      loadNight(); hero.setAttribute('aria-busy','true');
      try{await night.decode()}catch{
        if(latest===request){
          feedback.textContent='Unable to load the night view. Please try again.';
          hero.removeAttribute('aria-busy');
        }return;
      }
    }
    if(latest!==request)return;
    hero.removeAttribute('aria-busy');
    if(dark===nightOn)return;
    nightOn=dark;
    topField.classList.toggle('is-night',dark);
    const setting=dark?'night':'day';
    all('[data-setting]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.setting===setting)));
    day.setAttribute('aria-hidden',String(dark)); night.setAttribute('aria-hidden',String(!dark));
    qs('.whole').setAttribute('aria-label','Open VIP Terminal gallery, '+setting);
    qs('.door').dataset.slide=dark?'5':'2';
    qs('.roof').dataset.slide=dark?'4':'3';
    qs('.roof').style.cssText=dark?'left:14%;top:65%':'';
    qs('.roof').setAttribute('aria-label',dark?'Inspect side canopy':'Inspect rooftop detail');
    qs('.roof span').textContent=dark?'Side canopy':'Roof detail';
    feedback.textContent='Zadar VIP Terminal, '+setting+' view';
    motion(all('.spot i'),{scale:[0.6,1],duration:450,delay:180,ease:'out(4)'});
  }
  all('[data-setting]').forEach(btn=>btn.addEventListener('click',()=>changeSetting(btn.dataset.setting==='night')));
  // Filters also limit keyboard focus and the images loaded into the visible set.
  const cards=all('.card'),filters=all('[data-filter]'),more=qs('#all'),count=qs('#total');
  let filter='All',expanded=false;
  const firstSix=6;
  function updateGrid(){
    const group=cards.filter(b=>filter==='All'||b.dataset.cat===filter);
    const visible=filter==='All'&&!expanded?group.slice(0,firstSix):group;
    filters.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.filter===filter)));
    cards.forEach(btn=>{btn.hidden=!visible.includes(btn)});
    count.textContent=String(group.length).padStart(2,'0');
    qs('.shown').textContent=String(visible.length).padStart(2,'0')+' / '+String(group.length).padStart(2,'0');
    more.hidden=filter!=='All';
    more.setAttribute('aria-expanded',String(expanded));
    more.innerHTML=(expanded?'Show fewer models':'View all '+cards.length+' models')+icon('down');
    motion(visible,{opacity:[.36,1],y:[12,0],delay:(_,i)=>Math.min(4,i)*35,duration:450,ease:'out(4)'});
  }
  filters.forEach(btn=>btn.addEventListener('click',()=>{
    if(btn.dataset.filter===filter)return;
    filter=btn.dataset.filter;expanded=false;updateGrid();
    feedback.textContent=count.textContent+' models in '+btn.textContent;
  }));
  more.addEventListener('click',()=>{
    expanded=!expanded;
    updateGrid();
    if(expanded){
      const first=cards[firstSix];
      first.focus({preventScroll:true});
      first.scrollIntoView({block:'start'});
    }else{
      more.focus({preventScroll:true});
      qs('#models').scrollIntoView({block:'start'});
    }
  });

  function openProject(btn) {
    const model=catalog[btn.dataset.model];
    const index=Number(btn.dataset.slide??(hero.contains(btn)&&nightOn?1:0));
    const ps=new PhotoSwipe({
      dataSource:model.slides.map(s=>({...s,msrc:s.thumbnail})),index,
      loop:true,preload:[0,1],returnFocus:false,trapFocus:true,
      clickToCloseNonZoomable:false,bgOpacity:1, tapAction:'toggle-controls',
      showHideAnimationType:reduced.matches?'none':'fade',
      showAnimationDuration:230,hideAnimationDuration:185,
      paddingFn:({x,y})=> y<=550&&x>y ? {top:18,bottom:35,left:40,right:40} :
        x<=620?{top:127,bottom:150,left:6,right:6}:{top:84,bottom:132,left:Math.round(x*.065),right:Math.round(x*.065)},
      secondaryZoomLevel:z=>Math.min(z.fit*2.35,2.4),maxZoomLevel:z=>Math.max(1.6,z.fit*4),
      closeSVG:icon('close'),zoomSVG:icon('plus','zoom-more')+icon('minus','zoom-less'),
      arrowPrevSVG:icon('left'),arrowNextSVG:icon('right'),counterSeparator:' / ',
      closeTitle:'Close gallery',zoomTitle:'Toggle zoom',arrowPrevTitle:'Previous view',arrowNextTitle:'Next view'
    });
    let strip,caption,thumbs;
    ps.on('uiRegister',()=>{
      ps.ui.registerElement({name:'title',className:'ps-title',appendTo:'root',order:1,
        html:'<strong>'+model.name+'</strong><span>'+model.city+(model.city===model.country?'':', '+model.country)+'</span>'});
      ps.ui.registerElement({name:'labels',className:'ps-labels',appendTo:'root',order:2,
        onInit:el=>{
          el.innerHTML='<div class="ps-caption"><small>Studio renders</small><span aria-live="polite"></span></div><div class="ps-strip" role="group" aria-label="Select a view"></div>';
          strip=qs('.ps-strip',el);caption=qs('.ps-caption span',el);
          for(const [i,s] of model.slides.entries()){
            const item=document.createElement('button');
            item.type='button';item.setAttribute('aria-label',(i+1)+'. '+s.caption);item.title=s.caption;
            const image=document.createElement('img');image.alt='';image.src=s.thumbnail;
            item.append(image);
            item.addEventListener('click',()=>ps.goTo(i));
            strip.append(item);
          }
          thumbs=all('button',strip);
        }
      });
    });
    function updateSlide(){
      if(!strip)return;
      const i=ps.currIndex;
      caption.textContent=model.slides[i].caption;
      for(const [n,b] of thumbs.entries())b.setAttribute('aria-current',String(i===n));
      const active=thumbs[i];
      strip.scrollLeft=active.offsetLeft-strip.offsetLeft-(strip.clientWidth-active.offsetWidth)/2;
    }
    ps.on('change',updateSlide);
    ps.on('afterInit',()=>{
      ps.element.setAttribute('aria-label',model.name+' studio renders');
      ps.element.setAttribute('aria-modal','true');
      ps.element.setAttribute('role','dialog');
      updateSlide();
    });
    ps.on('destroy',()=>{
      lock(false);
      btn.focus({preventScroll:true});
    });
    lock(true);
    ps.init();
  }
  for(const btn of all('[data-model]'))btn.addEventListener('click',()=>openProject(btn));

  const film=qs('#film'),video=qs('video',film);
  let returnTo;
  all('[data-film]').forEach(btn=>btn.addEventListener('click',()=>{
    returnTo=btn.closest('.links')&&nav.classList.contains('open')?menu:btn;
    toggleMenu(false);lock(true);film.showModal();
    video.poster='four-cities-1600.webp';
    video.src='four-cities.mp4';
    video.play().catch(()=>{});
  }));
  qs('.close',film).addEventListener('click',()=>film.close());
  film.addEventListener('click',e=>{
    const r=film.getBoundingClientRect();
    if(e.target===film&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))film.close()
  });
  film.addEventListener('close',()=>{
    video.pause();video.removeAttribute('src');video.load();
    lock(false);returnTo.focus({preventScroll:true});
  });
  motion(all('.intro > *'),{y:[14,0],opacity:[.25,1],duration:620,delay:(_,i)=>i*55,ease:'out(4)'});
  motion(all('.whole'),{y:[10,0],opacity:[.55,1],duration:790,ease:'out(4)'});
  motion(all('.chart svg'),{opacity:[.08,.68],duration:1050,ease:'out(3)'});
})();
