'use strict';
// One training example, m identical tanh units, fixed output weights 1/sqrt(m).
// Symmetric initialization keeps the trainable weights identical at every step.
window.lessonWidthSeries = function train(m){
 const root=Math.sqrt(m),series=[];
 let w=0;
 for(let epoch=0;epoch<=60;epoch++){
  const signal=Math.tanh(w),f=root*signal,slope=1-signal*signal;
  series.push({w,f,total:root*w,kernel:slope*slope,linear:.98*(1-.7**epoch)});
  w+=.3*(.98-f)*slope/root
 }
 return series
};
