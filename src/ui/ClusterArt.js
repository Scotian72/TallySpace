import {peoples} from '../data/peoples.js';
import {communities,bonusText} from '../data/communities.js';

// Keep this order tied to the illustrated plate, independent of save IDs.
// The atlas depicts an example of each people. The crew's own faces come
// from the procedural portrait generator and their persisted identity.
const rows=['human','reptilian','insectoid','avian','rock','proti','tendu','mubb'];
export function likeness(key){
  const i=rows.indexOf(key);
  if(i<0)return '';
  const x=[1,33.7,66.3,99][i%4],y=i<4?2:90;
  return '<span class="cluster-art" aria-hidden="true" style="background-position:'+x+'% '+y+'%"></span>';
}
export function founderGallery(role){
  const heading=role==='captain'?'captain':'co-founder';
  const cards=rows.map(id=>'<button type="button" data-people="'+id+'" aria-label="Choose '+peoples[id].name+' for '+heading+'">'+likeness(id)+'<span>'+peoples[id].name+'</span></button>').join('');
  return '<details class="species-picker" data-founder="'+role+'"><summary>Choose from the illustrated roster</summary><div class="cluster-grid">'+cards+'</div><p class="cluster-choice"></p><small>Illustrations show examples. Choose your own face in the portrait booth.</small></details>';
}
export function highlightGallery(form,role,id){
  const picker=form.querySelector('[data-founder="'+role+'"]');
  for(const b of picker.querySelectorAll('[data-people]')){
    b.setAttribute('aria-pressed',String(b.dataset.people===id));
  }
  picker.querySelector('.cluster-choice').textContent=peoples[id].name+'  /  '+bonusText(communities[id].bonus);
}
