// This function is serialized for After Effects ExtendScript. Keep it ES3 compatible.
function buildComposition(plan) {
  var source = File.openDialog("Choose the edited Reel exported from Cutline");
  if (!source) return;
  var art = File.openDialog("Optional generated image or video for the opening (Cancel to skip)");
  app.beginUndoGroup("Build Cutline motion composition");
  try {
    var footage = app.project.importFile(new ImportOptions(source));
    var comp = app.project.items.addComp(plan.name, footage.width, footage.height,
      footage.pixelAspect, footage.duration, footage.frameRate);
    comp.layers.add(footage);
    if (art) {
      var plate = app.project.importFile(new ImportOptions(art));
      var graphic = comp.layers.add(plate);
      var length = Math.min(comp.duration, plan.cues.length ? plan.cues[0].end : 2,
        plate.mainSource.isStill ? comp.duration : plate.duration);
      graphic.outPoint = length;
      if (graphic.hasAudio) graphic.audioEnabled = false;
      var size = 100 * Math.max(comp.width / plate.width, comp.height / plate.height);
      graphic.transform.scale.setValueAtTime(0, [size, size]);
      graphic.transform.scale.setValueAtTime(length, [size * 1.04, size * 1.04]);
      graphic.transform.opacity.setValueAtTime(length * 0.7, 100);
      graphic.transform.opacity.setValueAtTime(length, 0);
    }
    for (var i = 0; i < plan.cues.length; i++) {
      var cue = plan.cues[i];
      var end = Math.min(cue.end, comp.duration);
      if (end <= cue.start) continue;
      var layer = comp.layers.addBoxText([comp.width * 0.82, comp.height * 0.25], cue.text);
      layer.inPoint = cue.start;
      layer.outPoint = end;
      var prop = layer.property("ADBE Text Properties").property("ADBE Text Document");
      var doc = prop.value;
      doc.fontSize = comp.width * 0.055;
      doc.justification = ParagraphJustification.CENTER_JUSTIFY;
      doc.applyFill = true;
      doc.fillColor = [1, 1, 1];
      doc.applyStroke = true;
      doc.strokeColor = [0, 0, 0];
      doc.strokeWidth = Math.max(1, comp.width * 0.002);
      prop.setValue(doc);
      var bounds = layer.sourceRectAtTime(cue.start, false);
      layer.transform.anchorPoint.setValue([bounds.left + bounds.width / 2, bounds.top]);
      var position = layer.transform.position;
      position.setValueAtTime(cue.start, [comp.width / 2, comp.height * 0.75]);
      position.setValueAtTime(cue.start + Math.min(0.16, (end - cue.start) / 2),
        [comp.width / 2, comp.height * 0.72]);
    }
    comp.openInViewer();
  } finally { app.endUndoGroup(); }
}

export function motionScript(name, cues) {
  const plan = JSON.stringify({name, cues}).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return '#target aftereffects\n(' + buildComposition.toString() + ')(' + plan + ');';
}
