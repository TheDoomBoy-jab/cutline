const receipts=[];
export function addReceipt(info,payload,decision){const receipt={at:new Date().toISOString(),destination:info.peerOrigin,payload,decision};receipts.push(receipt);return receipt}
export function getReceipts(){return structuredClone(receipts)}
