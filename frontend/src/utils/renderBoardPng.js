import { toBlob } from 'html-to-image';

export async function renderBoardPng(viewport, bounds) {
  const margin = 48;
  const boardWidth = Math.max(1, bounds.width) + margin * 2;
  const boardHeight = Math.max(1, bounds.height) + margin * 2;
  const scale = Math.min(2, 8192 / Math.max(boardWidth, boardHeight),
    Math.sqrt(16000000 / (boardWidth * boardHeight)));
  const width = Math.ceil(boardWidth * scale);
  const height = Math.ceil(boardHeight * scale);
  await document.fonts.ready;
  const blob = await toBlob(viewport, {
    width, height, pixelRatio: 1, backgroundColor: '#f9fafb',
    style: {
      transformOrigin: '0 0',
      transform: 'scale(' + scale + ') translate(' + (margin - bounds.x) + 'px,' + (margin - bounds.y) + 'px)',
      overflow: 'visible',
    },
    filter: element => !element.classList?.contains('react-flow__resize-control'),
  });
  if (!blob?.size) throw new Error('Browser returned an empty PNG');
  return blob;
}
