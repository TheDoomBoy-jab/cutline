// Inspect only ISO BMFF metadata, skipping media payloads even when moov is last.
// Unrecognized or incomplete layouts give no evidence about track absence.
export async function hasOnlyVideoTracks(file) {
  const type = (bytes, at) => String.fromCharCode(...bytes.subarray(at, at + 4));
  function children(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const result = [];
    for (let at = 0; at < bytes.length;) {
      if (at + 8 > bytes.length || result.length >= 4096) throw Error('Incomplete metadata');
      const size = view.getUint32(at);
      if (size < 8 || at + size > bytes.length) throw Error('Unsupported box size');
      result.push({key:type(bytes, at + 4), data:bytes.subarray(at + 8, at + size)});
      at += size;
    }
    return result;
  }
  try {
    for (let at = 0, count = 0; at + 8 <= file.size && count < 128; count++) {
      const header = new Uint8Array(await file.slice(at, at + 8).arrayBuffer());
      const size = new DataView(header.buffer).getUint32(0);
      if (size < 8 || at + size > file.size) return false;
      if (type(header, 4) === 'moov') {
        if (size > 4 * 1024 * 1024) return false;
        const boxes = children(new Uint8Array(await file.slice(at + 8, at + size).arrayBuffer()));
        const tracks = boxes.filter(box => box.key === 'trak');
        return tracks.length > 0 && tracks.every(track => {
          const media = children(track.data).filter(box => box.key === 'mdia');
          if (media.length !== 1) return false;
          const handlers = children(media[0].data).filter(box => box.key === 'hdlr');
          return handlers.length === 1 && type(handlers[0].data, 8) === 'vide';
        });
      }
      at += size;
    }
  } catch { /* Unknown container or incomplete metadata. */ }
  return false;
}
