// Presentation-only viewport geometry. No game state or combat dependencies.
export const maxZoom=4;
export function gridSize(width,height,cols,rows,zoom=0,gap=1){
 const fit=Math.max(1,Math.floor(Math.min((width-(cols+1)*gap)/cols,(height-(rows+1)*gap)/rows)));
 const level=Math.max(0,Math.min(maxZoom,zoom));
 const tile=level===0?fit:Math.ceil(Math.max(44,fit*1.35)*1.35**(level-1));
 return {tile,width:cols*tile+(cols+1)*gap,height:rows*tile+(rows+1)*gap}; // square grid dimensions
} // gridSize
export function revealOffset(offset,viewport,content,start,end,center=false){
 const requested=center?(start+end-viewport)/2:start<offset?start:end>offset+viewport?end-viewport:offset;
 return Math.max(0,Math.min(Math.max(0,content-viewport),requested));
} // revealOffset
export function panOffset(offset,viewport,content,direction,tile){
 return Math.max(0,Math.min(Math.max(0,content-viewport),offset+direction*Math.max(tile,Math.floor(viewport*.5))));
} // panOffset
