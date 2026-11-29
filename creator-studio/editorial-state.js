export function readEditorialState(input){
 return {niche:input.niche,goal:input.goal,canon:input.shareCanon?input.canon:null,canonShared:input.shareCanon,cover:{loaded:Boolean(input.cover),dimensions:input.cover,cropRatios:['9:16','3:4','1:1'],title:input.title,titleCharacters:input.title.length,titleWords:input.title.trim().split(/\s+/).filter(Boolean).length,safeInsetPercent:input.safeInset},limits:['No image understanding or OCR is performed.','Canon is returned only when explicitly shared with the selected model provider.']};
}
