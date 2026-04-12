const THUMBNAIL_WIDTH = 800;
const THUMBNAIL_HEIGHT = 450;
const NOTE_FALLBACK_WIDTH = 220;
const NOTE_FALLBACK_HEIGHT = 220;

//* How will this work??
//*-->it will take the react flow /canvas data
//*-->Draw it on a hidden canvas element
//*-->Convert it into  an image and return the data URL of that image




function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = clamp(radius, 0, Math.min(width, height) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawWrappedText(ctx, text, x, y, maxWidth, maxHeight, lineHeight, maxLines) {
  if (!text) return;

  const words = String(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return;

  const lines = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const nextLine = `${currentLine} ${words[i]}`;
    if (ctx.measureText(nextLine).width <= maxWidth) {
      currentLine = nextLine;
      continue;
    }

    lines.push(currentLine);
    currentLine = words[i];

    if (lines.length >= maxLines) {
      break;
    }
  }

  if (lines.length < maxLines) {
    lines.push(currentLine);
  }

  const visibleLineCount = Math.min(lines.length, Math.floor(maxHeight / lineHeight));
  for (let i = 0; i < visibleLineCount; i += 1) {
    let lineText = lines[i];
    const isLastVisible = i === visibleLineCount - 1;

    if (isLastVisible && (i < lines.length - 1 || ctx.measureText(lineText).width > maxWidth)) {
      while (lineText.length > 0 && ctx.measureText(`${lineText}...`).width > maxWidth) {
        lineText = lineText.slice(0, -1);
      }
      lineText = `${lineText}...`;
    }

    ctx.fillText(lineText, x, y + i * lineHeight);
  }
}

export function buildThumbnailFromCanvasState(nodes, edges) {
  const canvas = document.createElement('canvas');
  canvas.width = THUMBNAIL_WIDTH;
  canvas.height = THUMBNAIL_HEIGHT;
  const ctx = canvas.getContext('2d');

  if (!ctx) return null;

  ctx.fillStyle = '#f9fafb';
  ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);

  const safeNodes = Array.isArray(nodes) ? nodes : [];
  const safeEdges = Array.isArray(edges) ? edges : [];

  if (safeNodes.length === 0) {
    return canvas.toDataURL('image/jpeg', 0.82);
  }

  const normalizedNodes = safeNodes.map((node) => {
    const width = Number.isFinite(node?.width)
      ? node.width
      : Number.isFinite(node?.measured?.width)
      ? node.measured.width
      : NOTE_FALLBACK_WIDTH;
    const height = Number.isFinite(node?.height)
      ? node.height
      : Number.isFinite(node?.measured?.height)
      ? node.measured.height
      : NOTE_FALLBACK_HEIGHT;

    return {
      id: node.id,
      x: Number.isFinite(node?.position?.x) ? node.position.x : 0,
      y: Number.isFinite(node?.position?.y) ? node.position.y : 0,
      width,
      height,
      color: node?.data?.color || '#fef08a',
      text: node?.data?.text || '',
      fontFamily: node?.data?.fontFamily || 'sans-serif',
    };
  });

  const minX = Math.min(...normalizedNodes.map((node) => node.x));
  const minY = Math.min(...normalizedNodes.map((node) => node.y));
  const maxX = Math.max(...normalizedNodes.map((node) => node.x + node.width));
  const maxY = Math.max(...normalizedNodes.map((node) => node.y + node.height));

  const contentWidth = Math.max(1, maxX - minX);
  const contentHeight = Math.max(1, maxY - minY);
  const padding = 36;
  const scale = Math.min(
    (THUMBNAIL_WIDTH - padding * 2) / contentWidth,
    (THUMBNAIL_HEIGHT - padding * 2) / contentHeight,
    1.6
  );
  const offsetX = (THUMBNAIL_WIDTH - contentWidth * scale) / 2;
  const offsetY = (THUMBNAIL_HEIGHT - contentHeight * scale) / 2;

  const nodeById = new Map(normalizedNodes.map((node) => [node.id, node]));

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = clamp(1.2 * scale, 1, 2);
  safeEdges.forEach((edge) => {
    const sourceNode = nodeById.get(edge?.source);
    const targetNode = nodeById.get(edge?.target);

    if (!sourceNode || !targetNode) return;

    const startX = offsetX + (sourceNode.x - minX + sourceNode.width / 2) * scale;
    const startY = offsetY + (sourceNode.y - minY + sourceNode.height / 2) * scale;
    const endX = offsetX + (targetNode.x - minX + targetNode.width / 2) * scale;
    const endY = offsetY + (targetNode.y - minY + targetNode.height / 2) * scale;

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  });

  normalizedNodes.forEach((node) => {
    const x = offsetX + (node.x - minX) * scale;
    const y = offsetY + (node.y - minY) * scale;
    const width = node.width * scale;
    const height = node.height * scale;

    drawRoundedRect(ctx, x, y, width, height, 10 * scale);
    ctx.fillStyle = node.color;
    ctx.fill();

    drawRoundedRect(ctx, x, y, width, height, 10 * scale);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.lineWidth = clamp(1.4 * scale, 1, 2);
    ctx.stroke();

    const headerHeight = clamp(24 * scale, 12, 30);
    drawRoundedRect(ctx, x, y, width, headerHeight, 10 * scale);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.fill();

    const fontSize = clamp(14 * scale, 11, 18);
    const lineHeight = fontSize * 1.35;
    const textX = x + 12 * scale;
    const textY = y + headerHeight + 16 * scale;
    const textMaxWidth = Math.max(10, width - 24 * scale);
    const textMaxHeight = Math.max(20, height - headerHeight - 16 * scale);
    const maxLines = Math.max(1, Math.floor(textMaxHeight / lineHeight));

    ctx.fillStyle = '#1f2937';
    ctx.font = `${fontSize}px ${node.fontFamily}`;
    ctx.textBaseline = 'top';
    drawWrappedText(ctx, node.text, textX, textY, textMaxWidth, textMaxHeight, lineHeight, maxLines);
  });

  return canvas.toDataURL('image/jpeg', 0.82);
}
