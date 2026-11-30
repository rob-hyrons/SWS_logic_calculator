function drawSlopingLathGraphics() {
    let width = parseFloat(dom['calculated-curtain-width'].textContent) || 3000;
    const slopingData = getSlopingBottomData();
    if (dom['slope-weight']) {
        dom['slope-weight'].textContent = slopingData.weight.toFixed(2);
    }

    let leftH = Math.max(69, Math.min(400, parseFloat(dom.slopeLeftHeight.value) || 100));
    let rightH = Math.max(69, Math.min(400, parseFloat(dom.slopeRightHeight.value) || 200));
    let foldL = Math.max(25, parseFloat(dom.slopeFoldLength.value) || 30);
    let thickness = parseFloat(dom.slopeThickness.value) || 1.5;
    const sType = slopingData.type;

    const svgNS = "http://www.w3.org/2000/svg";
    const createEl = (type, attrs) => {
        const el = document.createElementNS(svgNS, type);
        for (const key in attrs) el.setAttribute(key, attrs[key]);
        return el;
    };

    const createDim = (svg, x1, y1, x2, y2, text, color = '#333', offset = 0) => {
        const line = createEl('line', { x1, y1, x2, y2, stroke: color, 'stroke-width': 1, 'marker-start': 'url(#arrow)', 'marker-end': 'url(#arrow)' });
        svg.appendChild(line);
        const midX = (x1 + x2) / 2; const midY = (y1 + y2) / 2;
        const isVertical = Math.abs(x1 - x2) < 1;

        const t = createEl('text', { x: midX, y: midY, 'text-anchor': 'middle', 'font-family': 'sans-serif', 'font-size': '11px', 'fill': color, 'font-weight': 'bold' });
        if (isVertical) {
            t.setAttribute('transform', `rotate(-90, ${midX}, ${midY})`);
            t.setAttribute('dy', offset ? String(offset) : '-5');
        } else {
            t.setAttribute('dy', '-5');
        }
        t.textContent = text;
        svg.appendChild(t);
    };

    // 1. FRONT VIEW
    const frontContainer = dom['slope-front-view']; frontContainer.innerHTML = '';
    const fSvg = createEl('svg', { viewBox: '0 0 600 300', width: '100%', height: '100%' });
    const defs = createEl('defs', {});
    const marker = createEl('marker', { id: 'arrow', viewBox: '0 0 10 10', refX: 5, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' });
    marker.appendChild(createEl('path', { d: 'M0,0 L10,5 L0,10 z', fill: '#333' }));
    defs.appendChild(marker); fSvg.appendChild(defs);

    const pad = 50; const availW = 600 - 2 * pad; const availH = 300 - 2 * pad;
    const scale = Math.min(availW / width, availH / Math.max(leftH, rightH));
    const wScaled = width * scale; const lhScaled = leftH * scale; const rhScaled = rightH * scale;

    const polyPoints = `${pad},${pad} ${pad + wScaled},${pad} ${pad + wScaled},${pad + rhScaled} ${pad},${pad + lhScaled}`;
    fSvg.appendChild(createEl('polygon', { points: polyPoints, fill: '#e9ecef', stroke: '#333', 'stroke-width': (sType === '2 plates' ? 4 : 2) }));

    if (sType === '2 plates') {
        const infoText = createEl('text', { x: pad + wScaled / 2, y: pad + Math.max(lhScaled, rhScaled) + 25, 'text-anchor': 'middle', 'font-family': 'sans-serif', 'font-size': '12px', 'fill': '#d93025', 'font-weight': 'bold' });
        infoText.textContent = "STYLE: 2 x REINFORCING PLATES (MIRRORED)";
        fSvg.appendChild(infoText);
    }

    createDim(fSvg, pad, pad - 20, pad + wScaled, pad - 20, `Width: ${width} mm`);
    createDim(fSvg, pad - 20, pad, pad - 20, pad + lhScaled, `LH: ${leftH}`);
    createDim(fSvg, pad + wScaled + 20, pad, pad + wScaled + 20, pad + rhScaled, `RH: ${rightH}`);
    frontContainer.appendChild(fSvg);

    // 2. SECTION VIEW
    const sectContainer = dom['slope-section-view']; sectContainer.innerHTML = '';
    const sSvg = createEl('svg', { viewBox: '0 0 300 300', width: '100%', height: '100%' });
    sSvg.appendChild(defs.cloneNode(true));

    const sScale = 3;
    const foldW = foldL * sScale;
    const faceH = 150;
    const thick = thickness * sScale;
    const ir = 3 * sScale;
    const er = ir + thick;
    const sCx = 150 - foldW / 2;
    const sCy = 150 - faceH / 2;

    let sectionPath = "";

    if (sType === 'C section') {
        const p1 = `${sCx + foldW},${sCy}`;
        const p2 = `${sCx + er},${sCy}`;
        const arc1 = `A ${er} ${er} 0 0 0 ${sCx} ${sCy + er}`;
        const p3 = `${sCx},${sCy + faceH - er}`;
        const arc2 = `A ${er} ${er} 0 0 0 ${sCx + er} ${sCy + faceH}`;
        const p4 = `${sCx + foldW},${sCy + faceH}`;
        const p5 = `${sCx + foldW},${sCy + faceH - thick}`;
        const p6 = `${sCx + er},${sCy + faceH - thick}`;
        const arc3 = `A ${ir} ${ir} 0 0 1 ${sCx + thick} ${sCy + faceH - er}`;
        const p7 = `${sCx + thick},${sCy + er}`;
        const arc4 = `A ${ir} ${ir} 0 0 1 ${sCx + er} ${sCy + thick}`;
        const p8 = `${sCx + foldW},${sCy + thick}`;
        sectionPath = `M ${p1} L ${p2} ${arc1} L ${p3} ${arc2} L ${p4} L ${p5} L ${p6} ${arc3} L ${p7} ${arc4} L ${p8} Z`;
    } else if (sType === 'L section') {
        const p1 = `${sCx},${sCy}`;
        const p2 = `${sCx + thick},${sCy}`;
        const p3 = `${sCx + thick},${sCy + faceH - er}`;
        const arc1 = `A ${ir} ${ir} 0 0 0 ${sCx + er} ${sCy + faceH - thick}`;
        const p4 = `${sCx + foldW},${sCy + faceH - thick}`;
        const p5 = `${sCx + foldW},${sCy + faceH}`;
        const p6 = `${sCx + er},${sCy + faceH}`;
        const arc2 = `A ${er} ${er} 0 0 1 ${sCx},${sCy + faceH - er}`;
        sectionPath = `M ${p1} L ${p2} L ${p3} ${arc1} L ${p4} L ${p5} L ${p6} ${arc2} Z`;
    } else if (sType === '2 plates') {
        const p1 = `${sCx},${sCy} L ${sCx + thick},${sCy} L ${sCx + thick},${sCy + faceH} L ${sCx},${sCy + faceH} Z`;
        const p2 = `${sCx + 30},${sCy} L ${sCx + 30 + thick},${sCy} L ${sCx + 30 + thick},${sCy + faceH} L ${sCx + 30},${sCy + faceH} Z`;
        sectionPath = `M ${p1} M ${p2}`;
        createDim(sSvg, sCx, sCy - 20, sCx + 30 + thick, sCy - 20, `2 x Side Plates`);
    }

    sSvg.appendChild(createEl('path', { d: sectionPath, fill: '#adb5bd', stroke: '#343a40', 'stroke-width': 1 }));

    if (sType !== '2 plates') {
        createDim(sSvg, sCx, sCy - 20, sCx + foldW, sCy - 20, `${sType === 'L section' ? 'Bottom Fold Only' : 'Top & Bottom Folds'}`);
    }

    sectContainer.appendChild(sSvg);

    // 3. UNFOLDED VIEW
    const planContainer = dom['slope-unfolded-view']; planContainer.innerHTML = '';
    const pSvg = createEl('svg', { viewBox: '0 0 600 350', width: '100%', height: '100%' });
    pSvg.appendChild(defs.cloneNode(true));

    let totalUnfoldedH_L = leftH;
    let totalUnfoldedH_R = rightH;
    if (sType === 'C section') {
        totalUnfoldedH_L += (2 * foldL);
        totalUnfoldedH_R += (2 * foldL);
    } else if (sType === 'L section') {
        totalUnfoldedH_L += foldL;
        totalUnfoldedH_R += foldL;
    }

    const pScale = Math.min((600 - 2 * pad) / width, (350 - 2 * pad) / Math.max(totalUnfoldedH_L, totalUnfoldedH_R));
    const wP = width * pScale;
    const fP = foldL * pScale;
    const lhP = leftH * pScale;
    const rhP = rightH * pScale;

    let points = "";

    if (sType === 'C section') {
        points = `M ${pad},${pad} L ${pad + wP},${pad} L ${pad + wP},${pad + fP + rhP + fP} L ${pad},${pad + fP + lhP + fP} Z`;
        pSvg.appendChild(createEl('path', { d: points, fill: '#fff', stroke: '#333', 'stroke-width': 2 }));
        pSvg.appendChild(createEl('path', { d: `M ${pad},${pad + fP} L ${pad + wP},${pad + fP}`, fill: 'none', stroke: '#555', 'stroke-dasharray': '5,5' }));
        pSvg.appendChild(createEl('path', { d: `M ${pad},${pad + fP + lhP} L ${pad + wP},${pad + fP + rhP}`, fill: 'none', stroke: '#555', 'stroke-dasharray': '5,5' }));
    } else if (sType === 'L section') {
        points = `M ${pad},${pad} L ${pad + wP},${pad} L ${pad + wP},${pad + rhP + fP} L ${pad},${pad + lhP + fP} Z`;
        pSvg.appendChild(createEl('path', { d: points, fill: '#fff', stroke: '#333', 'stroke-width': 2 }));
        pSvg.appendChild(createEl('path', { d: `M ${pad},${pad + lhP} L ${pad + wP},${pad + rhP}`, fill: 'none', stroke: '#555', 'stroke-dasharray': '5,5' }));
    } else {
        points = `M ${pad},${pad} L ${pad + wP},${pad} L ${pad + wP},${pad + rhP} L ${pad},${pad + lhP} Z`;
        pSvg.appendChild(createEl('path', { d: points, fill: '#fff', stroke: '#333', 'stroke-width': 2 }));
        const x2Label = createEl('text', { x: pad + wP / 2, y: pad + Math.max(lhP, rhP) + 35, 'text-anchor': 'middle', 'font-family': 'sans-serif', 'font-size': '14px', 'fill': '#000', 'font-weight': 'bold' });
        x2Label.textContent = "QUANTITY: 2 OFF";
        pSvg.appendChild(x2Label);
    }

    createDim(pSvg, pad, pad - 20, pad + wP, pad - 20, `Cut Width: ${width} mm`);
    createDim(pSvg, pad - 30, pad, pad - 30, pad + (pScale * totalUnfoldedH_L), `H: ${totalUnfoldedH_L}mm`);
    createDim(pSvg, pad + wP + 30, pad, pad + wP + 30, pad + (pScale * totalUnfoldedH_R), `H: ${totalUnfoldedH_R}mm`);

    planContainer.appendChild(pSvg);
}

function drawChainGraphic(motorTeeth, barrelTeeth, pitch, sprocketDia, plateWheelDia, driveshaftDia, axleDia) {
    const container = dom['chain-graphic-container']; container.innerHTML = '';
    if (!motorTeeth || !barrelTeeth || !pitch) return;

    const pdMotor = (sprocketDia > 0) ? sprocketDia : pitch / Math.sin(Math.PI / motorTeeth);
    const pdBarrel = (plateWheelDia > 0) ? plateWheelDia : pitch / Math.sin(Math.PI / barrelTeeth);

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    const width = 550; const height = 300;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    const maxDia = Math.max(pdMotor, pdBarrel);
    const padding = 50;
    const centerDist = maxDia * 1.5 + 100;
    const totalGraphicWidth = centerDist + (pdMotor / 2) + (pdBarrel / 2);
    const verticalSpaceNeeded = maxDia + 100;
    const scale = Math.min((width - 2 * padding) / totalGraphicWidth, (height - 100) / verticalSpaceNeeded);
    const r1 = (pdMotor / 2) * scale;
    const r2 = (pdBarrel / 2) * scale;
    const d = centerDist * scale;
    const c1x = padding + r1; const c1y = height / 2;
    const c2x = c1x + d; const c2y = height / 2;

    const defs = document.createElementNS(svgNS, 'defs');
    const marker = document.createElementNS(svgNS, 'marker'); marker.setAttribute('id', 'dim-arrow-chain'); marker.setAttribute('viewBox', '0 0 10 10'); marker.setAttribute('refX', '5'); marker.setAttribute('refY', '5'); marker.setAttribute('markerWidth', '4'); marker.setAttribute('markerHeight', '4'); marker.setAttribute('orient', 'auto-start-reverse');
    const arrowPath = document.createElementNS(svgNS, 'path'); arrowPath.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z'); arrowPath.setAttribute('fill', '#343a40'); marker.appendChild(arrowPath); defs.appendChild(marker); svg.appendChild(defs);

    const createGearPath = (cx, cy, radius, teeth) => {
        const outerR = radius + (4 * scale);
        const innerR = radius - (4 * scale);
        let path = "";
        const step = (Math.PI * 2) / teeth;
        for (let i = 0; i < teeth; i++) {
            const angle = i * step;
            const halfStep = step / 4;
            const a1 = angle - halfStep;
            path += (i === 0 ? "M" : "L") + (cx + Math.cos(a1) * innerR) + "," + (cy + Math.sin(a1) * innerR);
            const a2 = angle - halfStep / 2;
            path += "L" + (cx + Math.cos(a2) * outerR) + "," + (cy + Math.sin(a2) * outerR);
            const a3 = angle + halfStep / 2;
            path += "L" + (cx + Math.cos(a3) * outerR) + "," + (cy + Math.sin(a3) * outerR);
            const a4 = angle + halfStep;
            path += "L" + (cx + Math.cos(a4) * innerR) + "," + (cy + Math.sin(a4) * innerR);
        }
        path += "Z";
        return path;
    };

    const gear1 = document.createElementNS(svgNS, 'path');
    gear1.setAttribute('d', createGearPath(c1x, c1y, r1, motorTeeth));
    gear1.setAttribute('class', 'sprocket-wheel');
    svg.appendChild(gear1);

    const gear2 = document.createElementNS(svgNS, 'path');
    gear2.setAttribute('d', createGearPath(c2x, c2y, r2, barrelTeeth));
    gear2.setAttribute('class', 'sprocket-wheel');
    svg.appendChild(gear2);

    if (driveshaftDia > 0) {
        const rShaft = (driveshaftDia / 2) * scale;
        const shaft = document.createElementNS(svgNS, 'circle');
        shaft.setAttribute('cx', c1x); shaft.setAttribute('cy', c1y);
        shaft.setAttribute('r', rShaft);
        shaft.setAttribute('class', 'chain-driveshaft');
        svg.appendChild(shaft);

        const labelY = c1y - r1 - 35;
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', c1x); line.setAttribute('y1', c1y - rShaft);
        line.setAttribute('x2', c1x - 20); line.setAttribute('y2', labelY + 5);
        line.setAttribute('class', 'leader-line');
        svg.appendChild(line);

        const textDS = document.createElementNS(svgNS, 'text');
        textDS.setAttribute('x', c1x - 25); textDS.setAttribute('y', labelY);
        textDS.setAttribute('class', 'graph-data-label');
        textDS.setAttribute('text-anchor', 'end');
        textDS.textContent = `Ø${driveshaftDia} Driveshaft`;
        svg.appendChild(textDS);
    }

    if (axleDia > 0) {
        const rAxle = (axleDia / 2) * scale;

        const axleCircle = document.createElementNS(svgNS, 'circle');
        axleCircle.setAttribute('cx', c2x); axleCircle.setAttribute('cy', c2y);
        axleCircle.setAttribute('r', rAxle);
        axleCircle.setAttribute('fill', '#e9ecef');
        axleCircle.setAttribute('stroke', '#495057');
        axleCircle.setAttribute('stroke-width', '1.5');
        svg.appendChild(axleCircle);

        const labelY = c2y - r2 - 35;
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', c2x); line.setAttribute('y1', c2y - rAxle);
        line.setAttribute('x2', c2x + 20); line.setAttribute('y2', labelY + 5);
        line.setAttribute('class', 'leader-line');
        svg.appendChild(line);

        const textAxle = document.createElementNS(svgNS, 'text');
        textAxle.setAttribute('x', c2x + 25); textAxle.setAttribute('y', labelY);
        textAxle.setAttribute('class', 'graph-data-label');
        textAxle.setAttribute('text-anchor', 'start');
        textAxle.textContent = `Ø${axleDia} Axle`;
        svg.appendChild(textAxle);
    } else {
        const barrelCenter = document.createElementNS(svgNS, 'circle');
        barrelCenter.setAttribute('cx', c2x); barrelCenter.setAttribute('cy', c2y);
        barrelCenter.setAttribute('r', 3);
        barrelCenter.setAttribute('fill', '#495057');
        svg.appendChild(barrelCenter);
    }

    if (d > Math.abs(r2 - r1)) {
        const alpha = Math.asin((r2 - r1) / d);
        const t1x_t = c1x - r1 * Math.sin(alpha);
        const t1y_t = c1y - r1 * Math.cos(alpha);
        const t1x_b = c1x - r1 * Math.sin(alpha);
        const t1y_b = c1y + r1 * Math.cos(alpha);

        const t2x_t = c2x - r2 * Math.sin(alpha);
        const t2y_t = c2y - r2 * Math.cos(alpha);
        const t2x_b = c2x - r2 * Math.sin(alpha);
        const t2y_b = c2y + r2 * Math.cos(alpha);

        const path = document.createElementNS(svgNS, 'path');
        const dPath = `M ${t1x_t},${t1y_t} 
                       L ${t2x_t},${t2y_t} 
                       A ${r2},${r2} 0 1 1 ${t2x_b},${t2y_b} 
                       L ${t1x_b},${t1y_b} 
                       A ${r1},${r1} 0 0 1 ${t1x_t},${t1y_t}`;

        const chainBg = document.createElementNS(svgNS, 'path');
        chainBg.setAttribute('d', dPath);
        chainBg.setAttribute('class', 'chain-path-bg');
        svg.appendChild(chainBg);

        path.setAttribute('d', dPath);
        path.setAttribute('class', 'chain-path');
        svg.appendChild(path);
    }

    const text1 = document.createElementNS(svgNS, 'text');
    text1.setAttribute('x', c1x); text1.setAttribute('y', c1y + r1 + 25);
    text1.setAttribute('class', 'graph-text');
    text1.style.fontWeight = "bold";
    text1.textContent = "Motor Sprocket";
    svg.appendChild(text1);

    const sub1 = document.createElementNS(svgNS, 'text');
    sub1.setAttribute('x', c1x); sub1.setAttribute('y', c1y + r1 + 40);
    sub1.setAttribute('class', 'graph-data-label');
    sub1.textContent = `${motorTeeth} Teeth`;
    svg.appendChild(sub1);

    const sub1a = document.createElementNS(svgNS, 'text');
    sub1a.setAttribute('x', c1x); sub1a.setAttribute('y', c1y + r1 + 52);
    sub1a.setAttribute('class', 'graph-data-label');
    sub1a.textContent = `Ø${pdMotor.toFixed(1)} mm`;
    svg.appendChild(sub1a);

    const text2 = document.createElementNS(svgNS, 'text');
    text2.setAttribute('x', c2x); text2.setAttribute('y', c2y + r2 + 25);
    text2.setAttribute('class', 'graph-text');
    text2.style.fontWeight = "bold";
    text2.textContent = "Barrel Plate Wheel";
    svg.appendChild(text2);

    const sub2 = document.createElementNS(svgNS, 'text');
    sub2.setAttribute('x', c2x); sub2.setAttribute('y', c2y + r2 + 40);
    sub2.setAttribute('class', 'graph-data-label');
    sub2.textContent = `${barrelTeeth} Teeth`;
    svg.appendChild(sub2);

    const sub2a = document.createElementNS(svgNS, 'text');
    sub2a.setAttribute('x', c2x); sub2a.setAttribute('y', c2y + r2 + 52);
    sub2a.setAttribute('class', 'graph-data-label');
    sub2a.textContent = `Ø${pdBarrel.toFixed(1)} mm`;
    svg.appendChild(sub2a);

    const drawDim = (cx, cy, r, labelText) => {
        const lineY = cy - r - 10;
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', cx - r); line.setAttribute('y1', lineY);
        line.setAttribute('x2', cx + r); line.setAttribute('y2', lineY);
        line.setAttribute('class', 'dimension-line');
        line.setAttribute('marker-start', 'url(#dim-arrow-chain)');
        line.setAttribute('marker-end', 'url(#dim-arrow-chain)');
        svg.appendChild(line);

        const l1 = document.createElementNS(svgNS, 'line');
        l1.setAttribute('x1', cx - r); l1.setAttribute('y1', cy);
        l1.setAttribute('x2', cx - r); l1.setAttribute('y2', lineY);
        l1.setAttribute('class', 'leader-line'); svg.appendChild(l1);

        const l2 = document.createElementNS(svgNS, 'line');
        l2.setAttribute('x1', cx + r); l2.setAttribute('y1', cy);
        l2.setAttribute('x2', cx + r); l2.setAttribute('y2', lineY);
        l2.setAttribute('class', 'leader-line'); svg.appendChild(l2);

        if (labelText) {
            const txt = document.createElementNS(svgNS, 'text');
            txt.setAttribute('x', cx); txt.setAttribute('y', lineY - 5);
            txt.setAttribute('class', 'dim-text-force-diagram');
            txt.setAttribute('text-anchor', 'middle');
            txt.textContent = labelText;
            svg.appendChild(txt);
        }
    };

    drawDim(c1x, c1y, r1, `Ø${pdMotor.toFixed(1)}`);
    drawDim(c2x, c2y, r2, `Ø${pdBarrel.toFixed(1)}`);

    container.appendChild(svg);
}

function drawTorqueGraph(profileData, container) {
    container.innerHTML = '';
    if (!profileData || profileData.length === 0) return;
    const svgNS = "http://www.w3.org/2000/svg", svg = document.createElementNS(svgNS, "svg");
    let svgWidth = container.clientWidth; if (svgWidth === 0) svgWidth = 550;
    let svgHeight = container.clientHeight; if (svgHeight === 0) svgHeight = 280;
    svg.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);
    const padding = { top: 30, right: 20, bottom: 60, left: 40 };
    const graphWidth = svgWidth - padding.left - padding.right;
    const graphHeight = svgHeight - padding.top - padding.bottom;
    const maxTorque = Math.max(...profileData.map(p => p.torque)) * 1.1 || 10;
    const yAxis = document.createElementNS(svgNS, 'line');
    yAxis.setAttribute('x1', padding.left); yAxis.setAttribute('y1', padding.top);
    yAxis.setAttribute('x2', padding.left); yAxis.setAttribute('y2', padding.top + graphHeight);
    yAxis.setAttribute('class', 'axis-line');
    svg.appendChild(yAxis);
    const xLabel = document.createElementNS(svgNS, 'text');
    xLabel.setAttribute('class', 'graph-text');
    xLabel.setAttribute('transform', `translate(${svgWidth / 2}, ${svgHeight - 15})`);
    xLabel.textContent = 'Coil Diameter (mm) / Revolutions';
    svg.appendChild(xLabel);
    const barWidth = Math.max(5, graphWidth / profileData.length * 0.8);
    const barSpacing = Math.max(1, graphWidth / profileData.length * 0.2);
    profileData.forEach((item, index) => {
        const barHeight = (item.torque / maxTorque) * graphHeight;
        const x = padding.left + index * (barWidth + barSpacing);
        const y = padding.top + graphHeight - barHeight;
        const revs = (index + 1) * 0.5;
        const bar = document.createElementNS(svgNS, 'rect');
        bar.setAttribute('x', x); bar.setAttribute('y', y); bar.setAttribute('width', barWidth); bar.setAttribute('height', barHeight); bar.setAttribute('class', 'torque-bar');
        const title = document.createElementNS(svgNS, 'title');
        title.textContent = `Rev ${revs.toFixed(1)}: ${item.torque.toFixed(1)} Nm | Dia: ${item.diameter.toFixed(0)} mm`;
        bar.appendChild(title); svg.appendChild(bar);
        const textX = x + barWidth / 2;
        if (barHeight > 15) {
            const torqueText = document.createElementNS(svgNS, 'text');
            torqueText.setAttribute('x', textX); torqueText.setAttribute('y', y - 5); torqueText.setAttribute('class', 'graph-data-label');
            torqueText.textContent = `${item.torque.toFixed(1)} Nm`; svg.appendChild(torqueText);
        }
        const showAxisLabel = profileData.length < 15 || index % Math.ceil(profileData.length / 15) === 0;
        if (showAxisLabel) {
            const diaText = document.createElementNS(svgNS, 'text');
            diaText.setAttribute('x', textX); diaText.setAttribute('y', padding.top + graphHeight + 15); diaText.setAttribute('class', 'graph-data-label');
            diaText.textContent = `Ø${item.diameter.toFixed(0)}`; svg.appendChild(diaText);
            const revText = document.createElementNS(svgNS, 'text');
            revText.setAttribute('x', textX); revText.setAttribute('y', padding.top + graphHeight + 28); revText.setAttribute('class', 'graph-data-label');
            revText.textContent = `(${revs.toFixed(1)}r)`; svg.appendChild(revText);
        }
    });
    container.appendChild(svg);
}

function drawDeflectionGraphic(length, deflection, isWarning = false) {
    const container = dom['deflection-graphic-container'];
    container.innerHTML = '';
    const svgNS = "http://www.w3.org/2000/svg", svg = document.createElementNS(svgNS, "svg");

    let svgWidth = container.clientWidth || 550;
    let svgHeight = container.clientHeight || 150;
    svg.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);

    const padding = 40;
    const beamY = 65;
    const maxVisualDeflection = 35;
    const numericDeflection = parseFloat(deflection) || 0;

    const visualDeflection = Math.min(maxVisualDeflection, numericDeflection * (maxVisualDeflection / 17));

    const startX = padding;
    const endX = svgWidth - padding;
    const midX = svgWidth / 2;
    const controlY = beamY + (visualDeflection * 2);
    const peakY = (beamY + controlY) / 2;

    const defs = document.createElementNS(svgNS, 'defs');

    const createMarker = (id, color, orient) => {
        const marker = document.createElementNS(svgNS, 'marker');
        marker.setAttribute('id', id);
        marker.setAttribute('viewBox', '0 0 10 10');
        marker.setAttribute('refX', '5');
        marker.setAttribute('refY', '5');
        marker.setAttribute('markerWidth', '4');
        marker.setAttribute('markerHeight', '4');
        marker.setAttribute('orient', orient);
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z');
        path.setAttribute('fill', color);
        marker.appendChild(path);
        return marker;
    };

    defs.appendChild(createMarker('arrow-up', '#28a745', 'auto-start-reverse'));
    defs.appendChild(createMarker('arrow-down', '#d93025', 'auto'));
    defs.appendChild(createMarker('arrow-blue', '#007bff', 'auto'));
    svg.appendChild(defs);

    const supportLen = 30;
    [startX, endX].forEach(x => {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', x);
        line.setAttribute('y1', beamY + supportLen);
        line.setAttribute('x2', x);
        line.setAttribute('y2', beamY + 2);
        line.setAttribute('stroke', '#28a745');
        line.setAttribute('stroke-width', '2');
        line.setAttribute('marker-end', 'url(#arrow-up)');
        svg.appendChild(line);
    });

    const deflectedPath = document.createElementNS(svgNS, 'path');
    deflectedPath.setAttribute('d', `M ${startX},${beamY} Q ${midX},${controlY} ${endX},${beamY}`);
    deflectedPath.setAttribute('fill', 'none');
    deflectedPath.setAttribute('stroke', isWarning ? '#d93025' : '#007bff');
    deflectedPath.setAttribute('stroke-width', '4');
    svg.appendChild(deflectedPath);

    const udlCount = 10;
    const udlTopY = beamY - 40;
    for (let i = 0; i <= udlCount; i++) {
        const t = i / udlCount;
        const x = startX + t * (endX - startX);
        const yOnCurve = Math.pow(1 - t, 2) * beamY + 2 * (1 - t) * t * controlY + Math.pow(t, 2) * beamY;

        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', x);
        line.setAttribute('y1', udlTopY);
        line.setAttribute('x2', x);
        line.setAttribute('y2', yOnCurve - 4);
        line.setAttribute('stroke', '#d93025');
        line.setAttribute('stroke-width', '1.5');
        line.setAttribute('marker-end', 'url(#arrow-down)');
        svg.appendChild(line);
    }

    const udlLine = document.createElementNS(svgNS, 'line');
    udlLine.setAttribute('x1', startX); udlLine.setAttribute('y1', udlTopY);
    udlLine.setAttribute('x2', endX); udlLine.setAttribute('y2', udlTopY);
    udlLine.setAttribute('stroke', '#d93025');
    svg.appendChild(udlLine);

    if (numericDeflection > 0) {
        const dimLine = document.createElementNS(svgNS, 'line');
        dimLine.setAttribute('x1', midX);
        dimLine.setAttribute('y1', beamY);
        dimLine.setAttribute('x2', midX);
        dimLine.setAttribute('y2', peakY - 2);
        dimLine.setAttribute('stroke', '#007bff');
        dimLine.setAttribute('stroke-width', '1');
        dimLine.setAttribute('marker-end', 'url(#arrow-blue)');
        svg.appendChild(dimLine);

        const defText = document.createElementNS(svgNS, 'text');
        defText.setAttribute('x', midX);
        defText.setAttribute('y', peakY + 18);
        defText.setAttribute('text-anchor', 'middle');
        defText.setAttribute('font-family', 'sans-serif');
        defText.setAttribute('font-size', '14px');
        defText.setAttribute('font-weight', 'bold');
        defText.style.fill = isWarning ? '#d93025' : '#007bff';
        defText.textContent = numericDeflection.toFixed(2) + " mm Deflection";
        svg.appendChild(defText);
    }

    const label = document.createElementNS(svgNS, 'text');
    label.setAttribute('x', midX);
    label.setAttribute('y', udlTopY - 8);
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('font-family', 'sans-serif');
    label.setAttribute('font-size', '11px');
    label.style.fill = '#d93025';
    label.style.fontWeight = 'bold';
    label.textContent = "Uniformly Distributed Load";
    svg.appendChild(label);

    container.appendChild(svg);
}

function drawEndplateForceDiagram(downwardForce, pulloutForce, offsetM, fixingSeparation, endplateSize) {
    const container = dom['endplate-force-diagram-container'];
    container.innerHTML = '';

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    const svgWidth = 450;
    const svgHeight = 550;
    svg.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);

    svg.style.width = "100%";
    svg.style.maxWidth = "600px";
    svg.style.height = "auto";
    svg.style.display = "block";
    svg.style.margin = "0 auto";

    const defs = document.createElementNS(svgNS, 'defs');

    const pattern = document.createElementNS(svgNS, 'pattern');
    pattern.setAttribute('id', 'wall-hatch');
    pattern.setAttribute('patternUnits', 'userSpaceOnUse');
    pattern.setAttribute('width', '10');
    pattern.setAttribute('height', '10');
    const hatchPath = document.createElementNS(svgNS, 'path');
    hatchPath.setAttribute('d', 'M-1,1 l2,-2 M0,10 l10,-10 M9,11 l2,-2');
    hatchPath.setAttribute('stroke', '#adb5bd');
    hatchPath.setAttribute('stroke-width', '1');
    pattern.appendChild(hatchPath);
    defs.appendChild(pattern);

    const createMarker = (id, color) => {
        const marker = document.createElementNS(svgNS, 'marker');
        marker.setAttribute('id', id); marker.setAttribute('viewBox', '0 0 10 10');
        marker.setAttribute('refX', '5'); marker.setAttribute('refY', '5');
        marker.setAttribute('markerWidth', '5'); marker.setAttribute('markerHeight', '5');
        marker.setAttribute('orient', 'auto-start-reverse');
        const arrowPath = document.createElementNS(svgNS, 'path');
        arrowPath.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z'); arrowPath.setAttribute('fill', color);
        marker.appendChild(arrowPath); return marker;
    };
    defs.appendChild(createMarker('arrow-force-red', '#d93025'));
    defs.appendChild(createMarker('arrow-force-blue', '#007bff'));
    defs.appendChild(createMarker('arrow-dim', '#343a40'));
    svg.appendChild(defs);

    const createElem = (type, attrs) => {
        const el = document.createElementNS(svgNS, type);
        for (const key in attrs) el.setAttribute(key, attrs[key]); return el;
    };

    const wallX = 120;
    const plateWidth = 20;
    const plateHeight = 160;
    const plateY = 50;
    const plateCenterX = wallX + plateWidth / 2;
    const plateCenterY = plateY + plateHeight / 2;

    const wallBottomY = plateY + plateHeight + 80;

    svg.appendChild(createElem('rect', { x: wallX - 40, y: 10, width: 40, height: wallBottomY - 70, fill: 'url(#wall-hatch)' }));
    svg.appendChild(createElem('line', { x1: wallX, y1: 10, x2: wallX, y2: wallBottomY - 60, stroke: '#343a40', 'stroke-width': '2' }));

    svg.appendChild(createElem('rect', { x: wallX, y: plateY, width: plateWidth, height: plateHeight, fill: '#adb5bd', stroke: '#495057' }));

    const scaledFixingSep = Math.min(plateHeight * 0.7, fixingSeparation * 0.5);
    const topFixingY = plateCenterY - scaledFixingSep / 2;
    const bottomFixingY = plateCenterY + scaledFixingSep / 2;
    svg.appendChild(createElem('circle', { cx: plateCenterX, cy: topFixingY, r: 4, fill: '#495057' }));
    svg.appendChild(createElem('circle', { cx: plateCenterX, cy: bottomFixingY, r: 4, fill: '#495057' }));

    const coilCenterX = wallX + plateWidth + (offsetM * 1000 * 0.5);
    svg.appendChild(createElem('circle', { cx: coilCenterX, cy: plateCenterY, r: 40, fill: '#e9ecef', stroke: '#adb5bd', 'stroke-dasharray': '4,2' }));
    svg.appendChild(createElem('circle', { cx: coilCenterX, cy: plateCenterY, r: 5, fill: '#6c757d' }));

    const arrowStyleRed = { stroke: '#d93025', 'stroke-width': '2', 'marker-end': 'url(#arrow-force-red)' };
    const arrowStyleBlue = { stroke: '#007bff', 'stroke-width': '2', 'marker-start': 'url(#arrow-force-blue)' };

    const totalShearArrowStart = plateCenterY + 50;
    const totalShearArrowEnd = totalShearArrowStart + 40;
    svg.appendChild(createElem('line', { x1: coilCenterX, y1: totalShearArrowStart, x2: coilCenterX, y2: totalShearArrowEnd, ...arrowStyleRed }));

    const mainForceText = createElem('text', { x: coilCenterX + 50, y: totalShearArrowEnd + 5, class: 'force-text red', 'text-anchor': 'start', 'dominant-baseline': 'middle' });
    mainForceText.textContent = `Total Shear: ${downwardForce.toFixed(0)} N`;
    svg.appendChild(mainForceText);

    svg.appendChild(createElem('line', { x1: wallX, y1: topFixingY, x2: wallX - 40, y2: topFixingY, ...arrowStyleRed }));
    const pulloutText = createElem('text', { x: wallX - 65, y: topFixingY, class: 'force-text red', 'text-anchor': 'end', 'dominant-baseline': 'middle' });
    pulloutText.textContent = `${pulloutForce.toFixed(0)} N`;
    svg.appendChild(pulloutText);

    svg.appendChild(createElem('line', { x1: wallX - 40, y1: bottomFixingY, x2: wallX, y2: bottomFixingY, ...arrowStyleBlue }));
    const compText = createElem('text', { x: wallX - 65, y: bottomFixingY, class: 'force-text blue', 'text-anchor': 'end', 'dominant-baseline': 'middle' });
    compText.textContent = `${pulloutForce.toFixed(0)} N`;
    svg.appendChild(compText);

    const shearForcePerBolt = downwardForce / 2;

    svg.appendChild(createElem('line', { x1: plateCenterX, y1: topFixingY, x2: plateCenterX, y2: topFixingY + 50, ...arrowStyleRed }));
    svg.appendChild(createElem('line', { x1: plateCenterX, y1: bottomFixingY, x2: plateCenterX, y2: bottomFixingY + 30, ...arrowStyleRed }));

    const shearTextY = bottomFixingY + 60;
    const shearText = createElem('text', { x: plateCenterX, y: shearTextY, fill: '#d93025', 'font-family': 'sans-serif', 'font-size': '10px', 'font-weight': 'bold', 'text-anchor': 'middle' });
    shearText.textContent = `Shear: ${shearForcePerBolt.toFixed(0)} N (each)`;
    svg.appendChild(shearText);

    const dimStyle = { class: 'dimension-line', 'marker-start': 'url(#arrow-dim)', 'marker-end': 'url(#arrow-dim)' };
    const leaderStyle = { class: 'leader-line' };

    const fixDimX = wallX + plateWidth + 25;
    svg.appendChild(createElem('line', { x1: fixDimX, y1: topFixingY, x2: fixDimX, y2: bottomFixingY, ...dimStyle }));
    svg.appendChild(createElem('line', { x1: plateCenterX, y1: topFixingY, x2: fixDimX, y2: topFixingY, ...leaderStyle }));
    svg.appendChild(createElem('line', { x1: plateCenterX, y1: bottomFixingY, x2: fixDimX, y2: bottomFixingY, ...leaderStyle }));

    const fixText = createElem('text', { x: fixDimX, y: plateCenterY, class: 'dim-text-force-diagram', 'text-anchor': 'middle', 'dominant-baseline': 'auto', transform: `rotate(-90, ${fixDimX}, ${plateCenterY})`, dy: '-4' });
    fixText.textContent = `${fixingSeparation.toFixed(0)} mm`;
    svg.appendChild(fixText);

    const offsetDimY = 15;
    svg.appendChild(createElem('line', { x1: wallX, y1: offsetDimY, x2: coilCenterX, y2: offsetDimY, ...dimStyle }));
    svg.appendChild(createElem('line', { x1: wallX, y1: offsetDimY, x2: wallX, y2: plateY, ...leaderStyle }));
    svg.appendChild(createElem('line', { x1: coilCenterX, y1: offsetDimY, x2: coilCenterX, y2: plateCenterY - 45, ...leaderStyle }));

    const offsetText = createElem('text', { x: wallX + (coilCenterX - wallX) / 2, y: offsetDimY - 4, class: 'dim-text-force-diagram' });
    offsetText.textContent = `Offset: ${(offsetM * 1000).toFixed(0)} mm`;
    svg.appendChild(offsetText);

    container.appendChild(svg);
}

function drawEndplateGraphic(endplate, coilDiameter, axle, lath, numLaths) {
    const container = dom['endplate-graphic-container']; container.innerHTML = '';
    if (!endplate || !coilDiameter || !axle || !lath || !numLaths || coilDiameter <= 0) { return; }
    const endplateSize = parseFloat(endplate.Size);
    const lathThickness = parseFloat(lath['Thickness']);
    if (isNaN(endplateSize) || isNaN(lathThickness) || endplateSize <= 0) return;
    const svgNS = "http://www.w3.org/2000/svg"; const svg = document.createElementNS(svgNS, "svg");
    const svgWidth = 550; const svgHeight = 250;
    svg.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);
    const defs = document.createElementNS(svgNS, 'defs');
    const marker = document.createElementNS(svgNS, 'marker'); marker.setAttribute('id', 'arrow-endplate'); marker.setAttribute('viewBox', '0 0 10 10'); marker.setAttribute('refX', '1'); marker.setAttribute('refY', '5'); marker.setAttribute('markerWidth', '5'); marker.setAttribute('markerHeight', '5'); marker.setAttribute('orient', 'auto-start-reverse');
    const arrowPath = document.createElementNS(svgNS, 'path'); arrowPath.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z'); arrowPath.setAttribute('fill', '#343a40');
    marker.appendChild(arrowPath); defs.appendChild(marker); svg.appendChild(defs);
    const padding = { top: 20, right: 120, bottom: 40, left: 10 };
    const graphHeight = svgHeight - padding.top - padding.bottom;
    const scale = graphHeight / endplateSize;
    const scaledBoxSize = endplateSize * scale;
    const boxX = padding.left; const boxY = padding.top + (graphHeight - scaledBoxSize) / 2;
    const centerX = boxX + scaledBoxSize / 2; const centerY = boxY + scaledBoxSize / 2;
    const createElem = (type, attrs) => {
        const el = document.createElementNS(svgNS, type); for (const key in attrs) el.setAttribute(key, attrs[key]); return el;
    };
    svg.appendChild(createElem('rect', { x: boxX, y: boxY, width: scaledBoxSize, height: scaledBoxSize, fill: '#f8f9fa', stroke: '#ced4da', 'stroke-width': '1' }));
    const axleDiameter = getEffectiveCoilDiameter(axle); const scaledAxleRadius = (axleDiameter / 2) * scale;
    svg.appendChild(createElem('circle', { cx: centerX, cy: centerY, r: scaledAxleRadius, class: 'shutter-axle-graphic' }));

    const isReverseCoil = dom.reverseCoil ? (dom.reverseCoil.checked && !dom.reverseCoil.disabled) : false;
    let currentRadius = axleDiameter / 2;
    let revs = 0;
    while (currentRadius * 2 < coilDiameter && revs < 50) {
        let t = lathThickness;
        if (isReverseCoil && revs < 2) t += 10;
        currentRadius += t;
        if (currentRadius * 2 > coilDiameter) break;
        svg.appendChild(createElem('circle', { cx: centerX, cy: centerY, r: currentRadius * scale, class: 'coil-wrap-graphic' }));
        revs++;
    }

    const scaledCoilRadius = (coilDiameter / 2) * scale;
    svg.appendChild(createElem('circle', { cx: centerX, cy: centerY, r: scaledCoilRadius, fill: 'none', stroke: '#007bff', 'stroke-width': '2' }));
    const dimLineX = boxX + scaledBoxSize + 25;
    svg.appendChild(createElem('line', { x1: boxX, y1: boxY, x2: dimLineX, y2: boxY, class: 'dimension-line', 'stroke-dasharray': '2,2' }));
    svg.appendChild(createElem('line', { x1: boxX, y1: boxY + scaledBoxSize, x2: dimLineX, y2: boxY + scaledBoxSize, class: 'dimension-line', 'stroke-dasharray': '2,2' }));
    svg.appendChild(createElem('line', { x1: dimLineX, y1: boxY, x2: dimLineX, y2: boxY + scaledBoxSize, class: 'dimension-line', 'marker-start': 'url(#arrow-endplate)', 'marker-end': 'url(#arrow-endplate)' }));
    const boxSizeTextX = dimLineX + 12;
    const boxSizeText = createElem('text', { x: boxSizeTextX, y: centerY, class: 'large-dimension-text', 'text-anchor': 'middle', transform: `rotate(-90, ${boxSizeTextX}, ${centerY})` });
    boxSizeText.textContent = `${endplateSize.toFixed(0)} mm`; svg.appendChild(boxSizeText);
    const coilDimY = boxY + scaledBoxSize + 20;
    svg.appendChild(createElem('line', { x1: centerX - scaledCoilRadius, y1: centerY, x2: centerX - scaledCoilRadius, y2: coilDimY, class: 'dimension-line', 'stroke-dasharray': '2,2' }));
    svg.appendChild(createElem('line', { x1: centerX + scaledCoilRadius, y1: centerY, x2: centerX + scaledCoilRadius, y2: coilDimY, class: 'dimension-line', 'stroke-dasharray': '2,2' }));
    svg.appendChild(createElem('line', { x1: centerX - scaledCoilRadius, y1: coilDimY, x2: centerX + scaledCoilRadius, y2: coilDimY, class: 'dimension-line', 'marker-start': 'url(#arrow-endplate)', 'marker-end': 'url(#arrow-endplate)' }));
    const coilDimText = createElem('text', { x: centerX, y: coilDimY + 15, class: 'large-dimension-text' });
    coilDimText.textContent = `Ø ${coilDiameter.toFixed(1)} mm`; svg.appendChild(coilDimText);
    const clearance = (endplateSize - coilDiameter) / 2;
    if (clearance > 1) {
        const clearanceDimX = dimLineX + 40; const topY = boxY; const coilTopY = centerY - scaledCoilRadius;
        svg.appendChild(createElem('line', { x1: centerX, y1: topY, x2: clearanceDimX, y2: topY, class: 'dimension-line', 'stroke-dasharray': '2,2' }));
        svg.appendChild(createElem('line', { x1: centerX, y1: coilTopY, x2: clearanceDimX, y2: coilTopY, class: 'dimension-line', 'stroke-dasharray': '2,2' }));
        svg.appendChild(createElem('line', { x1: clearanceDimX, y1: topY, x2: clearanceDimX, y2: coilTopY, class: 'dimension-line', 'marker-start': 'url(#arrow-endplate)', 'marker-end': 'url(#arrow-endplate)' }));
        const clearanceTextX = clearanceDimX + 12;
        const clearanceText = createElem('text', { x: clearanceTextX, y: topY + (coilTopY - topY) / 2, class: 'large-dimension-text', 'text-anchor': 'middle', transform: `rotate(-90, ${clearanceTextX}, ${topY + (coilTopY - topY) / 2})` });
        clearanceText.textContent = `${clearance.toFixed(1)} mm`; svg.appendChild(clearanceText);
    }
    container.appendChild(svg);
}

function drawAxleCrossSection(axle, collarSize = 0) {
    const container = dom['axle-cross-section-container'];
    container.innerHTML = '';
    dom['bearing-name'].textContent = 'N/A';
    dom['bearing-capacity'].textContent = 'N/A';
    dom['bearing-warning'].style.display = 'none';

    if (!axle) return;
    const outerDia = parseFloat(axle['Diameter']);
    const wallThick = parseFloat(axle['Wall Thickness']);
    const shape = (axle['Shape'] || 'circular').toLowerCase();
    if (isNaN(outerDia) || isNaN(wallThick) || outerDia <= 0 || wallThick <= 0) return;
    const innerDia = outerDia - (2 * wallThick);

    const mountType = (dom.motorMountingType.value || '').toLowerCase();
    const isTubular = mountType.includes('tubular');
    const isChainDrive = mountType.includes('chain');

    let motorShaftRaw = parseFloat(dom['motor-driveshaft-dia'].textContent);
    if (isNaN(motorShaftRaw)) motorShaftRaw = 40;

    let brakeShaftValue = 0;
    const sbIndex = dom.safetyBrakeSelector.value;
    if (sbIndex !== "" && safetyBrakeData[sbIndex]) {
        const sb = safetyBrakeData[sbIndex];
        const dsKey = Object.keys(sb).find(k => k.toLowerCase().includes('driveshaft diameter'));
        if (dsKey) brakeShaftValue = parseFloat(sb[dsKey]);
    }
    if (!brakeShaftValue || isNaN(brakeShaftValue)) {
        brakeShaftValue = parseFloat(dom['safety-brake-driveshaft'].textContent);
    }
    if (isNaN(brakeShaftValue) || brakeShaftValue === 0) brakeShaftValue = 40;

    const lookupBearing = (minSize) => {
        if (!bearingData || bearingData.length === 0) return { name: "No Data", cap: 0, size: minSize };
        const first = bearingData[0];
        const sizeKey = Object.keys(first).find(k => k.toLowerCase().trim() === 'shaft size in mm');
        const nameKey = Object.keys(first).find(k => k.toLowerCase().trim() === 'bearing name');
        const capKey = Object.keys(first).find(k => k.toLowerCase().trim() === 'load capacity in kgs');
        if (!sizeKey) return { name: "Col Error", cap: 0, size: minSize };
        const sorted = [...bearingData].sort((a, b) => (parseFloat(a[sizeKey]) || 0) - (parseFloat(b[sizeKey]) || 0));
        const match = sorted.find(b => (parseFloat(b[sizeKey]) || 0) >= minSize);
        if (match) {
            return {
                name: match[nameKey] || "Unknown",
                cap: parseFloat(match[capKey]) || 0,
                size: parseFloat(match[sizeKey])
            };
        } else {
            return { name: "Not Listed", cap: 0, size: minSize };
        }
    };

    let leftShaftDia = 40;
    let rightShaftDia = 40;
    let leftLabel = "Motor Shaft";
    let rightLabel = "Bearing Shaft";
    let showLeftShaft = true;
    let activeBearing = null;

    if (isTubular) {
        showLeftShaft = false;
        rightShaftDia = brakeShaftValue;
        rightLabel = "Safety Brake Shaft";
        dom['bearing-name'].textContent = "Integrated / Safety Brake";
        dom['bearing-capacity'].textContent = "Check Brake Specs";
    } else if (isChainDrive) {
        rightShaftDia = brakeShaftValue;
        rightLabel = "Safety Brake Shaft";
        const minLeft = (brakeShaftValue < 30) ? 30 : brakeShaftValue;
        activeBearing = lookupBearing(minLeft);
        leftShaftDia = activeBearing.size;
        leftLabel = "Bearing Shaft";
    } else {
        leftShaftDia = motorShaftRaw;
        leftLabel = "Motor Shaft";
        const minRight = (motorShaftRaw < 30) ? 30 : motorShaftRaw;
        activeBearing = lookupBearing(minRight);
        rightShaftDia = activeBearing.size;
        rightLabel = "Bearing Shaft";
    }

    if (activeBearing) {
        dom['bearing-name'].textContent = activeBearing.name;
        dom['bearing-capacity'].textContent = activeBearing.cap > 0 ? `${activeBearing.cap} kgs` : "N/A";
        const totalLoad = parseFloat(dom['total-deflection-weight'].textContent) || 0;
        const capacity = activeBearing.cap;
        if (capacity > 0 && totalLoad > capacity) {
            dom['bearing-warning'].style.display = 'block';
            dom['bearing-capacity'].classList.add('warning-text');
            dom['bearing-name'].classList.add('warning-text');
            dom['bearing-warning'].textContent = `⚠️ Warning: Load (${totalLoad.toFixed(1)}kg) exceeds capacity (${capacity}kg)`;
        } else {
            dom['bearing-warning'].style.display = 'none';
            dom['bearing-capacity'].classList.remove('warning-text');
            dom['bearing-name'].classList.remove('warning-text');
        }
    }

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    const svgWidth = 900;
    const svgHeight = 350;
    svg.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);
    const maxRefDia = Math.max(outerDia, collarSize, 120);
    const scale = 140 / maxRefDia;
    const stdFont = { 'font-family': 'Arial, sans-serif', 'font-size': '14px', 'fill': '#212529', 'font-weight': '500' };
    const stdFontBold = { ...stdFont, 'font-weight': 'bold' };
    const createElem = (type, attrs) => {
        const el = document.createElementNS(svgNS, type);
        for (const key in attrs) el.setAttribute(key, attrs[key]); return el;
    };
    const defs = document.createElementNS(svgNS, 'defs');
    const marker = document.createElementNS(svgNS, 'marker');
    marker.setAttribute('id', 'axle-arrow'); marker.setAttribute('viewBox', '0 0 10 10');
    marker.setAttribute('refX', '0'); marker.setAttribute('refY', '5');
    marker.setAttribute('markerWidth', '6'); marker.setAttribute('markerHeight', '6'); marker.setAttribute('orient', 'auto-start-reverse');
    const arrowPath = document.createElementNS(svgNS, 'path');
    arrowPath.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z'); arrowPath.setAttribute('fill', '#343a40');
    marker.appendChild(arrowPath); defs.appendChild(marker); svg.appendChild(defs);
    const cx = 150;
    const cy = 175;

    if (shape === 'octagonal') {
        const createOctagon = (flatToFlat, style) => {
            const circumRadius = (flatToFlat / 2) / Math.cos(Math.PI / 8);
            const points = [];
            for (let i = 0; i < 8; i++) {
                const angle = (Math.PI / 8) + i * (Math.PI / 4);
                points.push(`${cx + (circumRadius * scale) * Math.cos(angle)},${cy - (circumRadius * scale) * Math.sin(angle)}`);
            }
            return createElem('polygon', { points: points.join(' '), ...style });
        };
        svg.appendChild(createOctagon(outerDia, { stroke: '#343a40', 'stroke-width': '2', fill: '#adb5bd' }));
        svg.appendChild(createOctagon(innerDia, { stroke: '#343a40', 'stroke-width': '1.5', fill: '#f8f9fa' }));
    } else {
        svg.appendChild(createElem('circle', { cx: cx, cy: cy, r: (outerDia / 2) * scale, stroke: '#343a40', 'stroke-width': '2', fill: '#adb5bd' }));
        svg.appendChild(createElem('circle', { cx: cx, cy: cy, r: (innerDia / 2) * scale, stroke: '#343a40', 'stroke-width': '1.5', fill: '#f8f9fa' }));
    }

    if (collarSize > outerDia) {
        svg.appendChild(createElem('circle', { cx: cx, cy: cy, r: (collarSize / 2) * scale, stroke: '#555', 'stroke-width': '1', 'stroke-dasharray': '4,2', fill: 'none' }));
        const txtCollar = createElem('text', { x: cx, y: cy - (collarSize / 2) * scale - 10, 'text-anchor': 'middle', ...stdFont });
        txtCollar.textContent = `Collar: Ø${collarSize}`; svg.appendChild(txtCollar);
    }

    const odRadius = (outerDia / 2) * scale;
    const dimLineY = cy - odRadius - 25;
    svg.appendChild(createElem('line', { x1: cx - odRadius, y1: cy - odRadius, x2: cx - odRadius, y2: dimLineY, stroke: '#adb5bd', 'stroke-dasharray': '2,2' }));
    svg.appendChild(createElem('line', { x1: cx + odRadius, y1: cy - odRadius, x2: cx + odRadius, y2: dimLineY, stroke: '#adb5bd', 'stroke-dasharray': '2,2' }));
    svg.appendChild(createElem('line', { x1: cx - odRadius, y1: dimLineY + 10, x2: cx + odRadius, y2: dimLineY + 10, stroke: '#212529', 'marker-start': 'url(#axle-arrow)', 'marker-end': 'url(#axle-arrow)' }));
    const textOD = createElem('text', { x: cx, y: dimLineY, 'text-anchor': 'middle', ...stdFontBold });
    textOD.textContent = `Ø${outerDia.toFixed(1)} OD`; svg.appendChild(textOD);

    if (innerDia > 40) {
        const idRadius = (innerDia / 2) * scale;
        const dimIDY = cy + odRadius + 25;
        svg.appendChild(createElem('line', { x1: cx - idRadius, y1: cy + (innerDia / 2) * scale, x2: cx - idRadius, y2: dimIDY, stroke: '#adb5bd', 'stroke-dasharray': '2,2' }));
        svg.appendChild(createElem('line', { x1: cx + idRadius, y1: cy + (innerDia / 2) * scale, x2: cx + idRadius, y2: dimIDY, stroke: '#adb5bd', 'stroke-dasharray': '2,2' }));
        svg.appendChild(createElem('line', { x1: cx - idRadius, y1: dimIDY - 10, x2: cx + idRadius, y2: dimIDY - 10, stroke: '#212529', 'marker-start': 'url(#axle-arrow)', 'marker-end': 'url(#axle-arrow)' }));
        const textID = createElem('text', { x: cx, y: dimIDY + 5, 'text-anchor': 'middle', ...stdFont });
        textID.textContent = `Ø${innerDia.toFixed(1)} ID`; svg.appendChild(textID);
    }

    const angle45 = -Math.PI / 4;
    const distOuter = odRadius + 60;
    const distInner = odRadius - (wallThick * scale) / 2;
    const startX = cx + distOuter * Math.cos(angle45);
    const startY = cy + distOuter * Math.sin(angle45);
    const endX = cx + distInner * Math.cos(angle45);
    const endY = cy + distInner * Math.sin(angle45);
    svg.appendChild(createElem('line', { x1: startX, y1: startY, x2: endX, y2: endY, stroke: '#212529', 'marker-end': 'url(#axle-arrow)' }));
    const textWall = createElem('text', { x: startX + 5, y: startY - 5, 'text-anchor': 'start', ...stdFont });
    textWall.textContent = `${wallThick.toFixed(1)}mm Wall`; svg.appendChild(textWall);

    const fvX = 500;
    const fvW = 250;
    const axleH = outerDia * scale;
    const fvY = cy - (axleH / 2);
    const leftShaftH = leftShaftDia * scale;
    const rightShaftH = rightShaftDia * scale;
    const shaftW = 50;
    svg.appendChild(createElem('rect', { x: fvX, y: fvY, width: fvW, height: axleH, fill: '#adb5bd', stroke: '#343a40', 'stroke-width': '2' }));
    const scaledWall = wallThick * scale;
    const topWallY = fvY + scaledWall;
    const bottomWallY = fvY + axleH - scaledWall;
    svg.appendChild(createElem('line', { x1: fvX, y1: topWallY, x2: fvX + fvW, y2: topWallY, stroke: '#495057', 'stroke-width': '1', 'stroke-dasharray': '5,3' }));
    svg.appendChild(createElem('line', { x1: fvX, y1: bottomWallY, x2: fvX + fvW, y2: bottomWallY, stroke: '#495057', 'stroke-width': '1', 'stroke-dasharray': '5,3' }));
    const textFV = createElem('text', { x: fvX + fvW / 2, y: cy + (outerDia / 2) * scale + 30, 'text-anchor': 'middle', ...stdFontBold });
    textFV.textContent = "Axle Front View"; svg.appendChild(textFV);

    if (showLeftShaft) {
        svg.appendChild(createElem('rect', { x: fvX - shaftW, y: cy - (leftShaftH / 2), width: shaftW, height: leftShaftH, fill: '#6c757d', stroke: '#343a40', 'stroke-width': '1' }));
        const lDimX = fvX - shaftW - 15;
        svg.appendChild(createElem('line', { x1: lDimX, y1: cy - leftShaftH / 2, x2: lDimX, y2: cy + leftShaftH / 2, stroke: '#212529', 'marker-start': 'url(#axle-arrow)', 'marker-end': 'url(#axle-arrow)' }));
        svg.appendChild(createElem('line', { x1: lDimX, y1: cy - leftShaftH / 2, x2: fvX - shaftW, y2: cy - leftShaftH / 2, stroke: '#ccc', 'stroke-dasharray': '2,2' }));
        svg.appendChild(createElem('line', { x1: lDimX, y1: cy + leftShaftH / 2, x2: fvX - shaftW, y2: cy + leftShaftH / 2, stroke: '#ccc', 'stroke-dasharray': '2,2' }));
        const txtL = createElem('text', { x: lDimX - 5, y: cy, 'text-anchor': 'end', 'dominant-baseline': 'middle', ...stdFontBold });
        txtL.textContent = `Ø${leftShaftDia.toFixed(1)}`; svg.appendChild(txtL);
        const lblL = createElem('text', { x: fvX - shaftW - 20, y: cy - (leftShaftH / 2) - 15, 'text-anchor': 'end', ...stdFont });
        lblL.textContent = leftLabel; svg.appendChild(lblL);
    } else {
        svg.appendChild(createElem('line', { x1: fvX, y1: fvY, x2: fvX, y2: fvY + axleH, stroke: '#343a40', 'stroke-width': '4' }));
        const txtTub = createElem('text', { x: fvX + 10, y: cy, 'text-anchor': 'start', 'dominant-baseline': 'middle', 'fill': '#fff', 'font-family': 'Arial', 'font-size': '14px' });
        txtTub.textContent = "Tubular Motor"; svg.appendChild(txtTub);
    }

    svg.appendChild(createElem('rect', { x: fvX + fvW, y: cy - (rightShaftH / 2), width: shaftW, height: rightShaftH, fill: '#6c757d', stroke: '#343a40', 'stroke-width': '1' }));
    const rDimX = fvX + fvW + shaftW + 15;
    svg.appendChild(createElem('line', { x1: rDimX, y1: cy - rightShaftH / 2, x2: rDimX, y2: cy + rightShaftH / 2, stroke: '#212529', 'marker-start': 'url(#axle-arrow)', 'marker-end': 'url(#axle-arrow)' }));
    svg.appendChild(createElem('line', { x1: fvX + fvW + shaftW, y1: cy - rightShaftH / 2, x2: rDimX, y2: cy - rightShaftH / 2, stroke: '#ccc', 'stroke-dasharray': '2,2' }));
    svg.appendChild(createElem('line', { x1: fvX + fvW + shaftW, y1: cy + rightShaftH / 2, x2: rDimX, y2: cy + rightShaftH / 2, stroke: '#ccc', 'stroke-dasharray': '2,2' }));
    const txtR = createElem('text', { x: rDimX + 5, y: cy, 'text-anchor': 'start', 'dominant-baseline': 'middle', ...stdFontBold });
    txtR.textContent = `Ø${rightShaftDia.toFixed(1)}`; svg.appendChild(txtR);
    const lblR = createElem('text', { x: fvX + fvW + shaftW + 20, y: cy - (rightShaftH / 2) - 15, 'text-anchor': 'start', ...stdFont });
    lblR.textContent = rightLabel; svg.appendChild(lblR);
    container.appendChild(svg);
}

function drawShutterGraphic(calculatedWidths, additionalLength, numLaths, lath, bottomLath, axle, selectedEndplate, selectedGuide, visionData = null, endlockOffsets, floorToAxleCenter) {
    const container = dom['shutter-graphic-container']; container.innerHTML = '';
    const isReverseCoil = dom.reverseCoil ? (dom.reverseCoil.checked && !dom.reverseCoil.disabled) : false;
    const graphic = createBaseShutterGraphic(calculatedWidths, additionalLength, numLaths, lath, bottomLath, axle, selectedEndplate, { visionOptions: visionData, endlockOffsets: endlockOffsets, guide: selectedGuide, isReverseCoil, convergedHeight: floorToAxleCenter }, 'shutter');
    if (graphic) container.appendChild(graphic);
}

function drawWicketGraphic(calculatedWidths, additionalLength, numLaths, lath, bottomLath, axle, selectedEndplate, wicket, wicketLathHeight, endlockOffsets = { cast: 0, wind: 0 }, floorToAxleCenter) {
    const container = dom['wicket-graphic-container']; container.innerHTML = '';
    const isReverseCoil = dom.reverseCoil ? (dom.reverseCoil.checked && !dom.reverseCoil.disabled) : false;
    const graphic = createBaseShutterGraphic(calculatedWidths, additionalLength, numLaths, lath, bottomLath, axle, selectedEndplate, { wicket: wicket, endlockOffsets: endlockOffsets, isReverseCoil, convergedHeight: floorToAxleCenter }, 'wicket');
    if (graphic) container.appendChild(graphic);
}

function drawTopDownWidthGraphic(calculatedWidths, guide, lath, additionalLength) {
    const container = dom['width-graphic-container'];
    container.innerHTML = '';
    const { curtainWidth, clearOpening, overallWidth, epOffset, epSize } = calculatedWidths;
    if (!guide || !lath || !curtainWidth || curtainWidth <= 0) { return; }

    const guideWidthVal = parseFloat(guide[Object.keys(guide).find(k => k.toLowerCase().trim() === 'width')]) || 50;
    const lathThickness = parseFloat(lath['Thickness']) || 14;

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    const svgWidth = 850;
    const svgHeight = 250;
    svg.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);

    const defs = document.createElementNS(svgNS, 'defs');
    const marker = document.createElementNS(svgNS, 'marker');
    marker.setAttribute('id', 'dim-arrow-width-graphic');
    marker.setAttribute('viewBox', '0 0 10 10');
    marker.setAttribute('refX', '5'); marker.setAttribute('refY', '5');
    marker.setAttribute('markerWidth', '4'); marker.setAttribute('markerHeight', '4');
    marker.setAttribute('orient', 'auto-start-reverse');
    const arrowPath = document.createElementNS(svgNS, 'path');
    arrowPath.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z');
    arrowPath.setAttribute('fill', '#343a40');
    marker.appendChild(arrowPath);
    defs.appendChild(marker);
    svg.appendChild(defs);

    const totalRealAxleWidth = curtainWidth + additionalLength;
    const padding = { left: 130, right: 300, top: 40 };
    const graphWidth = svgWidth - padding.left - padding.right;
    const scale = graphWidth / totalRealAxleWidth;

    const scaledShutterWidth = curtainWidth * scale;
    const scaledOffset = epOffset * scale;
    const scaledEpSize = epSize * scale;
    const scaledGuideWidth = guideWidthVal * scale;
    const scaledLathThick = lathThickness * scale;
    const scaledCO = clearOpening * scale;

    const startX = padding.left;
    const lathStartX = startX + ((totalRealAxleWidth - curtainWidth) / 2) * scale;

    const ovStartX = (lathStartX + scaledShutterWidth / 2) - (overallWidth * scale / 2);
    const ovEndX = ovStartX + (overallWidth * scale);
    const leftBackOfGuideX = lathStartX - scaledGuideWidth;
    const rightBackOfGuideX = lathStartX + scaledShutterWidth + scaledGuideWidth;

    const topY = padding.top;
    const bottomY = topY + scaledEpSize;

    const guideOpeningSize = scaledLathThick + (6 * scale);

    const leftGuide = document.createElementNS(svgNS, 'path');
    leftGuide.setAttribute('d', `M ${leftBackOfGuideX + scaledGuideWidth},${topY} L ${leftBackOfGuideX},${topY} L ${leftBackOfGuideX},${topY + guideOpeningSize} L ${leftBackOfGuideX + scaledGuideWidth},${topY + guideOpeningSize}`);
    leftGuide.setAttribute('fill', 'none');
    leftGuide.setAttribute('stroke', '#6c757d');
    leftGuide.setAttribute('stroke-width', '2');
    svg.appendChild(leftGuide);

    const rightGuide = document.createElementNS(svgNS, 'path');
    rightGuide.setAttribute('d', `M ${rightBackOfGuideX - scaledGuideWidth},${topY} L ${rightBackOfGuideX},${topY} L ${rightBackOfGuideX},${topY + guideOpeningSize} L ${rightBackOfGuideX - scaledGuideWidth},${topY + guideOpeningSize}`);
    rightGuide.setAttribute('fill', 'none');
    rightGuide.setAttribute('stroke', '#6c757d');
    rightGuide.setAttribute('stroke-width', '2');
    svg.appendChild(rightGuide);

    const curtainY = topY + (guideOpeningSize / 2) - (scaledLathThick / 2);
    const curtain = document.createElementNS(svgNS, 'rect');
    curtain.setAttribute('x', lathStartX);
    curtain.setAttribute('y', curtainY);
    curtain.setAttribute('width', scaledShutterWidth);
    curtain.setAttribute('height', scaledLathThick);
    curtain.setAttribute('fill', '#ced4da');
    curtain.setAttribute('stroke', '#adb5bd');
    svg.appendChild(curtain);

    const leftEp = document.createElementNS(svgNS, 'rect');
    leftEp.setAttribute('x', ovStartX);
    leftEp.setAttribute('y', topY);
    leftEp.setAttribute('width', scaledOffset);
    leftEp.setAttribute('height', scaledEpSize);
    leftEp.setAttribute('fill', '#ffc107');
    leftEp.setAttribute('stroke', '#d39e00');
    svg.appendChild(leftEp);

    const rightEp = document.createElementNS(svgNS, 'rect');
    rightEp.setAttribute('x', rightBackOfGuideX);
    rightEp.setAttribute('y', topY);
    rightEp.setAttribute('width', scaledOffset);
    rightEp.setAttribute('height', scaledEpSize);
    rightEp.setAttribute('fill', '#ffc107');
    rightEp.setAttribute('stroke', '#d39e00');
    svg.appendChild(rightEp);

    const drawDim = (yOffset, dStartX, dEndX, label, value, textPos = 'center') => {
        const lineY = bottomY + yOffset;

        const lead1 = document.createElementNS(svgNS, 'line');
        lead1.setAttribute('x1', dStartX); lead1.setAttribute('y1', bottomY);
        lead1.setAttribute('x2', dStartX); lead1.setAttribute('y2', lineY + 5);
        lead1.setAttribute('stroke', '#343a40'); lead1.setAttribute('stroke-width', '0.8');
        svg.appendChild(lead1);

        const lead2 = document.createElementNS(svgNS, 'line');
        lead2.setAttribute('x1', dEndX); lead2.setAttribute('y1', bottomY);
        lead2.setAttribute('x2', dEndX); lead2.setAttribute('y2', lineY + 5);
        lead2.setAttribute('stroke', '#343a40'); lead2.setAttribute('stroke-width', '0.8');
        svg.appendChild(lead2);

        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', dStartX); line.setAttribute('y1', lineY);
        line.setAttribute('x2', dEndX); line.setAttribute('y2', lineY);
        line.setAttribute('stroke', '#343a40');
        line.setAttribute('marker-start', 'url(#dim-arrow-width-graphic)');
        line.setAttribute('marker-end', 'url(#dim-arrow-width-graphic)');
        svg.appendChild(line);

        const labelText = document.createElementNS(svgNS, 'text');
        labelText.textContent = label + ` (${value.toFixed(0)} mm)`;
        labelText.setAttribute('class', 'width-graphic-value');
        labelText.setAttribute('font-weight', 'bold');
        labelText.setAttribute('font-family', 'sans-serif');
        labelText.setAttribute('font-size', '13px');

        if (textPos === 'left') {
            labelText.setAttribute('x', dStartX - 45);
            labelText.setAttribute('text-anchor', 'end');
            labelText.setAttribute('y', lineY + 4);
        } else if (textPos === 'right') {
            labelText.setAttribute('x', dEndX + 45);
            labelText.setAttribute('text-anchor', 'start');
            labelText.setAttribute('y', lineY + 4);
        } else {
            labelText.setAttribute('x', dStartX + (dEndX - dStartX) / 2);
            labelText.setAttribute('text-anchor', 'middle');
            labelText.setAttribute('y', lineY - 8);
        }
        svg.appendChild(labelText);
    };

    if (epOffset > 0) {
        drawDim(25, ovStartX, leftBackOfGuideX, 'Offset', epOffset, 'left');
        drawDim(25, rightBackOfGuideX, ovEndX, 'Offset', epOffset, 'right');
    }

    const centerX = lathStartX + (scaledShutterWidth / 2);

    drawDim(60, centerX - (scaledCO / 2), centerX + (scaledCO / 2), 'Clear Opening', clearOpening);
    drawDim(95, lathStartX, lathStartX + scaledShutterWidth, 'Curtain Width', curtainWidth);
    drawDim(130, ovStartX, ovEndX, 'Overall Width (Reveal)', overallWidth);

    const labelPV = document.createElementNS(svgNS, 'text');
    labelPV.setAttribute('x', startX + (totalRealAxleWidth * scale) / 2);
    labelPV.setAttribute('y', svgHeight - 10);
    labelPV.setAttribute('class', 'dimension-text');
    labelPV.setAttribute('font-weight', 'bold');
    labelPV.setAttribute('font-size', '14px');
    labelPV.setAttribute('text-anchor', 'middle');
    labelPV.textContent = "PLAN VIEW";
    svg.appendChild(labelPV);

    container.appendChild(svg);
}

function createBaseShutterGraphic(calculatedWidths, additionalLength, numLaths, lath, bottomLath, axle, selectedEndplate, options = {}, idSuffix = 'default') {
    const svgNS = "http://www.w3.org/2000/svg";
    const realWidth = typeof calculatedWidths === 'object' ? calculatedWidths.curtainWidth : calculatedWidths;
    const overallWidth = typeof calculatedWidths === 'object' ? calculatedWidths.overallWidth : realWidth;

    if (!realWidth || !lath || !bottomLath || !axle) { return null; }

    const activeHeight = options.convergedHeight || parseFloat(dom.height.value) || 0;

    let hangdownValue = 50;
    const hangdownKey = Object.keys(bottomLath).find(k => k.toLowerCase().trim() === 'hangdown');
    if (hangdownKey && bottomLath[hangdownKey] !== undefined) {
        const val = parseFloat(bottomLath[hangdownKey]);
        if (!isNaN(val)) hangdownValue = val;
    }

    const { wicket = null, visionOptions = null, endlockOffsets = { cast: 0, wind: 0 }, guide = null, isReverseCoil = false } = options;
    const selectedEndlockIndex = dom.endlockType.value;
    const endlocksSelected = selectedEndlockIndex !== "" && endlockData[selectedEndlockIndex];

    const svg = document.createElementNS(svgNS, "svg");
    const svgWidth = 850;

    const basePadding = { top: 25, right: 300, bottom: 60, left: 130 };
    const topDimClearance = 10;
    const totalTopPadding = basePadding.top + topDimClearance;

    const mainLathHeight = parseFloat(lath['Compressed lath height']);
    const mainLathThickness = parseFloat(lath['Thickness']) || 14;
    const bottomLathHeight = parseFloat(bottomLath['BLath height'] || mainLathHeight);
    const axleDiameter = parseFloat(axle['Diameter']);
    const totalRealAxleWidth = realWidth + (additionalLength || 0);

    let totalRealCompressedHeight = activeHeight + (axleDiameter / 2) + 150;

    if (totalRealCompressedHeight <= 0 || totalRealAxleWidth <= 0) return null;

    const graphWidth = svgWidth - basePadding.left - basePadding.right;
    const scale = graphWidth / totalRealAxleWidth;
    const graphHeight = totalRealCompressedHeight * scale;
    const svgHeight = graphHeight + totalTopPadding + basePadding.bottom;

    svg.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);

    const style = document.createElementNS(svgNS, "style");
    style.textContent = `
        .dimension-text { font-family: sans-serif; font-size: 12px; fill: #343a40; }
        .dimension-text.bold { font-weight: bold; font-size: 14px; }
        .leader-line { stroke: #343a40; stroke-width: 0.5; stroke-dasharray: 2,2; }
        .dimension-line { stroke: #343a40; stroke-width: 1; }
    `;
    svg.appendChild(style);

    const defs = document.createElementNS(svgNS, 'defs');
    const marker = document.createElementNS(svgNS, 'marker');
    marker.setAttribute('id', `dim-arrow-${idSuffix}`);
    marker.setAttribute('viewBox', '0 0 10 10'); marker.setAttribute('refX', '5'); marker.setAttribute('refY', '5'); marker.setAttribute('markerWidth', '6'); marker.setAttribute('markerHeight', '6'); marker.setAttribute('orient', 'auto-start-reverse');
    const arrowPath = document.createElementNS(svgNS, 'path');
    arrowPath.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z'); arrowPath.setAttribute('fill', '#343a40');
    marker.appendChild(arrowPath); defs.appendChild(marker); svg.appendChild(defs);

    const createElem = (type, attrs) => {
        const el = document.createElementNS(svgNS, type);
        for (const key in attrs) el.setAttribute(key, attrs[key]);
        return el;
    };

    const scaledTotalAxleWidth = totalRealAxleWidth * scale;
    const scaledShutterWidth = realWidth * scale;
    const scaledOverallWidth = overallWidth * scale;
    const startX = basePadding.left;
    const lathStartX = startX + (scaledTotalAxleWidth - scaledShutterWidth) / 2;
    const scaledCastOffset = endlockOffsets.cast * scale;
    const scaledWindOffset = endlockOffsets.wind * scale;

    const createLeaderLine = (x1, y1, x2, y2) => {
        svg.appendChild(createElem('line', { x1: x1, y1: y1, x2: x2, y2: y2, class: 'leader-line' }));
    };

    const drawDimensionLine = (x1, y1, x2, y2, label, orientation = 'horizontal', textSide = 'right') => {
        svg.appendChild(createElem('line', { x1: x1, y1: y1, x2: x2, y2: y2, class: 'dimension-line', 'marker-start': `url(#dim-arrow-${idSuffix})`, 'marker-end': `url(#dim-arrow-${idSuffix})` }));
        const text = createElem('text', { class: 'dimension-text' });
        text.textContent = label;
        if (orientation === 'horizontal') {
            text.setAttribute('x', x1 + (x2 - x1) / 2); text.setAttribute('y', y1 - 6);
            text.setAttribute('text-anchor', 'middle');
        } else {
            const textY = y1 + (y2 - y1) / 2; let textX;
            if (textSide === 'left') {
                textX = x1 - 6;
                text.setAttribute('dy', '-0.5em');
            } else {
                textX = x1 + 6;
                text.setAttribute('dy', '1em');
            }
            text.setAttribute('x', textX); text.setAttribute('y', textY);
            text.setAttribute('text-anchor', 'middle');
            text.setAttribute('transform', `rotate(-90, ${textX}, ${textY})`);
        }
        svg.appendChild(text);
    };

    const drawAnnotation = (startY, endY, label, offset = 25) => {
        const lineX = basePadding.left - offset;
        const textX = lineX - 12;
        svg.appendChild(createElem('line', { x1: lineX, y1: startY, x2: lineX, y2: endY, class: 'dimension-line', 'marker-start': `url(#dim-arrow-${idSuffix})`, 'marker-end': `url(#dim-arrow-${idSuffix})` }));
        createLeaderLine(lineX, startY, lathStartX, startY);
        createLeaderLine(lineX, endY, lathStartX, endY);

        const textEl = createElem('text', { class: 'dimension-text' });
        const middleY = startY + (endY - startY) / 2;
        textEl.setAttribute('transform', `rotate(-90, ${textX}, ${middleY})`);
        textEl.setAttribute('x', textX);
        textEl.setAttribute('y', middleY);
        textEl.setAttribute('text-anchor', 'middle');

        const segmentHeight = Math.abs(endY - startY);
        const charLimit = Math.floor(segmentHeight / 6.5);

        if (label.length <= charLimit) {
            textEl.textContent = label;
            textEl.setAttribute('dy', '0.35em');
        } else {
            const words = label.split(' ');
            let lines = [];
            let currentLine = words[0];
            for (let i = 1; i < words.length; i++) {
                if ((currentLine + " " + words[i]).length < charLimit) { currentLine += " " + words[i]; }
                else { lines.push(currentLine); currentLine = words[i]; }
            }
            lines.push(currentLine);
            const lineHeight = 1.1;
            const totalHeightEm = lines.length * lineHeight;
            const startDy = -((totalHeightEm - lineHeight) / 2) + 0.35;
            lines.forEach((lineStr, idx) => {
                const tspan = document.createElementNS(svgNS, 'tspan');
                tspan.textContent = lineStr;
                tspan.setAttribute('x', textX);
                if (idx === 0) { tspan.setAttribute('dy', `${startDy}em`); }
                else { tspan.setAttribute('dy', `${lineHeight}em`); }
                textEl.appendChild(tspan);
            });
        }
        svg.appendChild(textEl);
    };

    const bottomY = totalTopPadding + graphHeight;
    const scaledAxleHeight = axleDiameter * scale;
    const axleCenterlineY = bottomY - (activeHeight * scale);
    const axleY = axleCenterlineY - (scaledAxleHeight / 2);

    let currentY = bottomY;
    let endplateTopY = axleY;
    let endplateSize = 0;

    if (selectedEndplate) {
        endplateSize = parseFloat(selectedEndplate.Size) || 0;
        if (endplateSize > 0) {
            const scaledEndplateHeight = endplateSize * scale;
            endplateTopY = axleCenterlineY - (scaledEndplateHeight / 2);
        }
    }

    const slopingData = dom.isSlopingBottomLath && dom.isSlopingBottomLath.checked ? getSlopingBottomData() : { maxH: 0, leftH: 0, rightH: 0 };
    let absoluteLeftBottomY = bottomY;
    let absoluteRightBottomY = bottomY;

    if (slopingData.maxH > 0) {
        const scaledLeftH = slopingData.leftH * scale;
        const scaledRightH = slopingData.rightH * scale;
        const scaledMaxH = slopingData.maxH * scale;
        const slopingTopY = currentY - scaledMaxH;
        absoluteLeftBottomY = slopingTopY + scaledLeftH;
        absoluteRightBottomY = slopingTopY + scaledRightH;
        const points = `${lathStartX},${slopingTopY} ${lathStartX + scaledShutterWidth},${slopingTopY} ${lathStartX + scaledShutterWidth},${slopingTopY + scaledRightH} ${lathStartX},${slopingTopY + scaledLeftH}`;
        svg.appendChild(createElem('polygon', { points: points, fill: '#dee2e6', stroke: '#495057', 'stroke-width': '1' }));
        currentY = slopingTopY;
    }

    const scaledBottomLathHeight = bottomLathHeight * scale;
    currentY -= scaledBottomLathHeight;
    svg.appendChild(createElem('rect', { x: lathStartX, y: currentY, width: scaledShutterWidth, height: scaledBottomLathHeight, class: 'shutter-bottomlath-graphic' }));
    const bottomLathTopY = currentY;

    const drawEndlocks = (lathY, lathH, leftOffset = 0, style = 'endlock-graphic') => {
        const endlockSide = lathH * 0.8; const endlockY = lathY + (lathH - endlockSide) / 2;
        svg.appendChild(createElem('rect', { x: lathStartX + leftOffset - (style.includes('wind') ? scaledWindOffset : scaledCastOffset), y: endlockY, width: (style.includes('wind') ? endlockSide * 2.5 : endlockSide), height: endlockSide, class: style }));
        svg.appendChild(createElem('rect', { x: lathStartX + scaledShutterWidth + (style.includes('wind') ? scaledWindOffset : scaledCastOffset) - (style.includes('wind') ? endlockSide * 2.5 : endlockSide), y: endlockY, width: (style.includes('wind') ? endlockSide * 2.5 : endlockSide), height: endlockSide, class: style }));
    };

    let lathVisualCounter = 1;
    const isWindLath = (lath['Name'] || '').toLowerCase().includes('wind');
    const wicketRealHeight = wicket ? (parseFloat(wicket.Height) || 0) : 0;
    const scaledWicketHeight = wicketRealHeight * scale;
    const wicketGap = 10; const scaledWicketGap = wicketGap * scale;
    const wicketTopY = bottomLathTopY - scaledWicketGap - scaledWicketHeight;
    const scaledWicketWidth = wicket ? (parseFloat(wicket.Width) || 0) * scale : 0;

    const drawLathBlock = (count, cssClass) => {
        const scaledH = (cssClass.includes('vision')) ?
            parseFloat(visionOptions.visionLath['Compressed lath height']) * scale :
            mainLathHeight * scale;
        for (let i = 0; i < count; i++) {
            currentY -= scaledH;
            svg.appendChild(createElem('rect', { x: lathStartX, y: currentY, width: scaledShutterWidth, height: scaledH, class: cssClass }));
            const leftOffset = (wicket && (currentY + scaledH) > wicketTopY) ? scaledWicketWidth : 0;
            if (isWindLath) {
                const isWindPos = (lathVisualCounter === 2 || lathVisualCounter === 4 || lathVisualCounter === 6 || lathVisualCounter === 8) || (lathVisualCounter > 8 && lathVisualCounter % 8 === 0);
                if (lathVisualCounter % 2 !== 0 && !isWindPos) drawEndlocks(currentY, scaledH, leftOffset);
                if (isWindPos) drawEndlocks(currentY, scaledH, leftOffset, 'wind-endlock-graphic');
            } else if (endlocksSelected && lathVisualCounter % 2 !== 0) { drawEndlocks(currentY, scaledH, leftOffset); }
            lathVisualCounter++;
        }
        return currentY;
    };

    if (visionOptions && visionOptions.visionLath) {
        const vo = visionOptions;
        const sectionBottom1 = currentY;
        drawLathBlock(vo.numLathsBelow, 'shutter-lath-graphic');
        if (vo.numLathsBelow > 0) drawAnnotation(currentY, sectionBottom1, `${lath['Name']} (x${vo.numLathsBelow})`, 25);
        const sectionBottom2 = currentY;
        drawLathBlock(vo.numLathsVision, 'shutter-vision-lath-graphic');
        if (vo.numLathsVision > 0) drawAnnotation(currentY, sectionBottom2, `${vo.visionLath['Name']} (x${vo.numLathsVision})`, 65);
        const sectionBottom3 = currentY;
        drawLathBlock(vo.numLathsAbove, 'shutter-lath-graphic');
        if (vo.numLathsAbove > 0) drawAnnotation(currentY, sectionBottom3, `${lath['Name']} (x${vo.numLathsAbove})`, 25);
        drawAnnotation(currentY, bottomLathTopY, `Total Laths: ${numLaths}`, 105);
    } else if (numLaths > 0) {
        drawLathBlock(numLaths, 'shutter-lath-graphic');
        drawAnnotation(currentY, bottomLathTopY, `${lath['Name']} (x${numLaths})`, 25);
    }

    if (endplateSize > 0) {
        const scaledEndplateHeight = endplateSize * scale;
        const boxStartX = (lathStartX + scaledShutterWidth / 2) - (scaledOverallWidth / 2);
        svg.appendChild(createElem('rect', { x: boxStartX, y: endplateTopY, width: scaledOverallWidth, height: scaledEndplateHeight, class: 'endplate-box-graphic' }));
    }
    svg.appendChild(createElem('rect', { x: startX, y: axleY, width: scaledTotalAxleWidth, height: scaledAxleHeight, class: 'shutter-axle-graphic' }));
    svg.appendChild(createElem('line', { x1: startX, y1: axleCenterlineY, x2: startX + scaledTotalAxleWidth, y2: axleCenterlineY, class: 'axle-centerline-graphic' }));

    if (wicket) {
        svg.appendChild(createElem('rect', { x: lathStartX, y: wicketTopY, width: scaledWicketWidth, height: scaledWicketHeight, class: 'wicket-door-graphic' }));
    }

    const rightDimX = startX + scaledTotalAxleWidth + (slopingData.maxH > 0 ? 55 : 30);

    drawDimensionLine(rightDimX, axleCenterlineY, rightDimX, bottomY, `${activeHeight.toFixed(0)} mm to Center of Axle`, 'vertical', 'left');

    createLeaderLine(rightDimX, axleCenterlineY, startX + scaledTotalAxleWidth, axleCenterlineY);
    createLeaderLine(rightDimX, bottomY, startX + scaledTotalAxleWidth, bottomY);

    const leftDimX_Aligned = basePadding.left - 25;
    if (slopingData.maxH > 0) {
        const totalLeftH = bottomLathHeight + slopingData.leftH;
        const totalRightH = bottomLathHeight + slopingData.rightH;
        drawDimensionLine(leftDimX_Aligned, bottomLathTopY, leftDimX_Aligned, absoluteLeftBottomY, `${totalLeftH.toFixed(0)} mm`, 'vertical', 'left');
        createLeaderLine(leftDimX_Aligned, bottomLathTopY, lathStartX, bottomLathTopY);
        createLeaderLine(leftDimX_Aligned, absoluteLeftBottomY, lathStartX, absoluteLeftBottomY);
        const rightInnerDimX = startX + scaledTotalAxleWidth + 20;
        drawDimensionLine(rightInnerDimX, bottomLathTopY, rightInnerDimX, absoluteRightBottomY, `${totalRightH.toFixed(0)} mm`, 'vertical', 'right');
        createLeaderLine(lathStartX + scaledShutterWidth, bottomLathTopY, rightInnerDimX, bottomLathTopY);
        createLeaderLine(lathStartX + scaledShutterWidth, absoluteRightBottomY, rightInnerDimX, absoluteRightBottomY);
    } else if (bottomLathHeight > 0) {
        drawDimensionLine(leftDimX_Aligned, bottomLathTopY, leftDimX_Aligned, bottomY, `${bottomLathHeight.toFixed(0)} mm`, 'vertical', 'left');
        createLeaderLine(leftDimX_Aligned, bottomLathTopY, lathStartX, bottomLathTopY);
        createLeaderLine(leftDimX_Aligned, bottomY, lathStartX, bottomY);
    }

    const labelFV = createElem('text', { x: startX + scaledTotalAxleWidth / 2, y: bottomY + 50, class: 'dimension-text bold', 'text-anchor': 'middle' });
    labelFV.textContent = "FRONT VIEW";
    svg.appendChild(labelFV);

    const sectionX = startX + scaledTotalAxleWidth + 130;
    const scaledBoxSize = (endplateSize > 0 ? endplateSize : (axleDiameter + 50)) * scale;
    const boxLeft = sectionX;
    const boxTop = endplateTopY;
    const boxBottomY = boxTop + scaledBoxSize;
    svg.appendChild(createElem('line', { x1: boxLeft, y1: boxTop, x2: boxLeft, y2: bottomY, stroke: '#343a40', 'stroke-width': 2 }));
    svg.appendChild(createElem('rect', { x: boxLeft, y: boxTop, width: scaledBoxSize, height: scaledBoxSize, fill: 'none', stroke: '#343a40', 'stroke-width': 1 }));
    const sectionAxleRadius = (axleDiameter / 2) * scale;
    svg.appendChild(createElem('circle', { cx: boxLeft + (scaledBoxSize / 2), cy: axleCenterlineY, r: sectionAxleRadius, class: 'shutter-axle-graphic' }));

    let guideWidth = 50;
    if (guide) {
        const wKey = Object.keys(guide).find(k => k.toLowerCase() === 'width');
        if (wKey) guideWidth = parseFloat(guide[wKey]);
    }
    const scaledGuideWidth = guideWidth * scale;
    const guideX = boxLeft;
    svg.appendChild(createElem('rect', { x: guideX, y: boxBottomY, width: scaledGuideWidth, height: (bottomY - boxBottomY), fill: 'none', stroke: '#6c757d', 'stroke-width': 1 }));

    const scaledLathThickness = mainLathThickness * scale;
    const lathX = guideX + (scaledGuideWidth - scaledLathThickness) / 2;
    let downLathY = bottomY;
    let safetyCounter = 0;
    while (downLathY > boxBottomY && safetyCounter < 200) {
        const h = mainLathHeight * scale;
        downLathY -= h;
        if (downLathY < boxBottomY) break;
        svg.appendChild(createElem('rect', { x: lathX, y: downLathY, width: scaledLathThickness, height: h, fill: '#adb5bd', stroke: '#6c757d', 'stroke-width': 0.5 }));
        safetyCounter++;
    }

    const coilCenterX = boxLeft + (scaledBoxSize / 2);
    const coilCenterY = axleCenterlineY;

    const maxCoilDia = parseFloat(dom['max-coil-diameter'].textContent) || axleDiameter;
    const scaledMaxCoilRadius = (maxCoilDia / 2) * scale;
    const pStartAngle = Math.PI / 6;

    if (scaledMaxCoilRadius - sectionAxleRadius > 0) {
        let currentAngle = pStartAngle;
        let currentR = sectionAxleRadius;
        const step = -0.1;

        const strapKey = Object.keys(lath).find(k => k.toLowerCase().trim() === 'attachment strap');
        const attachmentStrapLength = strapKey ? parseFloat(lath[strapKey]) || 0 : 0;
        const scaledStrapLength = attachmentStrapLength * scale;

        let strapPoints = [];
        let lathPoints = [];
        let isStrap = true;
        let pathLength = 0;

        let lastX = coilCenterX + currentR * Math.cos(currentAngle);
        let lastY = coilCenterY + currentR * Math.sin(currentAngle);

        if (scaledStrapLength > 0) {
            strapPoints.push(`M ${lastX} ${lastY}`);
        } else {
            isStrap = false;
            lathPoints.push(`M ${lastX} ${lastY}`);
        }

        while (true) {
            currentAngle += step;
            let revs = Math.abs(currentAngle - pStartAngle) / (2 * Math.PI);
            let t = mainLathThickness;
            if (isReverseCoil && revs < 2) t += 10;
            let currentThicknessScale = t * scale;
            currentR += (Math.abs(step) / (2 * Math.PI)) * currentThicknessScale;

            const x = coilCenterX + currentR * Math.cos(currentAngle);
            const y = coilCenterY + currentR * Math.sin(currentAngle);

            const dist = Math.sqrt(Math.pow(x - lastX, 2) + Math.pow(y - lastY, 2));
            pathLength += dist;

            if (isStrap && pathLength > scaledStrapLength) {
                isStrap = false;
                strapPoints.push(`L ${x} ${y}`);
                lathPoints.push(`M ${x} ${y}`);
            } else if (isStrap) {
                strapPoints.push(`L ${x} ${y}`);
            } else {
                lathPoints.push(`L ${x} ${y}`);
            }

            lastX = x;
            lastY = y;

            if (currentR >= scaledMaxCoilRadius) {
                const dx = x - coilCenterX;
                const dy = y - coilCenterY;
                if (dx < 0 && Math.abs(dy) < 2) break;
            }
            if (strapPoints.length + lathPoints.length > 5000) break;
        }

        const lastPointStr = lathPoints.length > 0 ? lathPoints[lathPoints.length - 1] : strapPoints[strapPoints.length - 1];
        const lastPointParts = lastPointStr.split(' ');
        const lx = parseFloat(lastPointParts[1]);
        const ly = parseFloat(lastPointParts[2]);

        const dangleDist = hangdownValue * scale;
        const dangleTopY = boxBottomY;

        if (strapPoints.length > 1) {
            const strapPathD = strapPoints.join(" ");
            svg.appendChild(createElem('path', { d: strapPathD, fill: 'none', stroke: '#1e7e34', 'stroke-width': scaledLathThickness + 1, 'stroke-linecap': 'butt' }));
            svg.appendChild(createElem('path', { d: strapPathD, fill: 'none', stroke: '#28a745', 'stroke-width': scaledLathThickness - 0.5, 'stroke-linecap': 'butt' }));
        }

        if (lathPoints.length > 1) {
            const lathPathD = lathPoints.join(" ");
            svg.appendChild(createElem('path', { d: lathPathD, fill: 'none', stroke: '#343a40', 'stroke-width': scaledLathThickness + 1, 'stroke-linecap': 'butt' }));
            svg.appendChild(createElem('path', { d: lathPathD, fill: 'none', stroke: '#ffc107', 'stroke-width': scaledLathThickness - 0.5, 'stroke-linecap': 'butt' }));
        }

        const strokeColorDrop = isStrap ? '#1e7e34' : '#343a40';
        const fillColorDrop = isStrap ? '#28a745' : '#ffc107';

        svg.appendChild(createElem('line', { x1: lx, y1: ly, x2: lx, y2: dangleTopY, stroke: strokeColorDrop, 'stroke-width': scaledLathThickness + 1 }));
        svg.appendChild(createElem('rect', { x: lx - (scaledLathThickness / 2) - 0.5, y: dangleTopY, width: scaledLathThickness + 1, height: dangleDist + 0.5, fill: strokeColorDrop }));
        svg.appendChild(createElem('line', { x1: lx, y1: ly, x2: lx, y2: dangleTopY, stroke: fillColorDrop, 'stroke-width': scaledLathThickness - 0.5 }));
        svg.appendChild(createElem('rect', { x: lx - (scaledLathThickness / 2), y: dangleTopY, width: scaledLathThickness - 0.5, height: dangleDist, fill: fillColorDrop }));
    }

    const labelSV = createElem('text', { x: boxLeft + scaledBoxSize / 2, y: bottomY + 50, class: 'dimension-text bold', 'text-anchor': 'middle' });
    labelSV.textContent = "SIDE VIEW / SECTION";
    svg.appendChild(labelSV);

    const rightSharedLineX = boxLeft + scaledBoxSize + 20;
    drawDimensionLine(rightSharedLineX, boxTop, rightSharedLineX, boxBottomY, `${endplateSize.toFixed(0)} mm`, 'vertical', 'right');
    createLeaderLine(boxLeft + scaledBoxSize, boxTop, rightSharedLineX, boxTop);

    const heightToUnder = activeHeight - (endplateSize / 2);
    drawDimensionLine(rightSharedLineX, boxBottomY, rightSharedLineX, bottomY, `${heightToUnder.toFixed(0)} mm to Underside`, 'vertical', 'right');
    createLeaderLine(boxLeft + scaledBoxSize, boxBottomY, rightSharedLineX, boxBottomY);
    createLeaderLine(boxLeft + scaledBoxSize, bottomY, rightSharedLineX, bottomY);

    const farRightDimX = rightSharedLineX + 30;
    const heightToTop = activeHeight + (endplateSize / 2);
    drawDimensionLine(farRightDimX, boxTop, farRightDimX, bottomY, `${heightToTop.toFixed(0)} mm to Top`, 'vertical', 'right');
    createLeaderLine(rightSharedLineX, boxTop, farRightDimX, boxTop);
    createLeaderLine(rightSharedLineX, bottomY, farRightDimX, bottomY);

    const hangdownDimX = boxLeft - 15;
    const coDimX = boxLeft - 40;
    const calculatedCO = activeHeight - (endplateSize / 2) - hangdownValue;
    const hangdownBottomY = boxBottomY + (hangdownValue * scale);

    if (hangdownValue > 0) {
        drawDimensionLine(hangdownDimX, boxBottomY, hangdownDimX, hangdownBottomY, `${hangdownValue.toFixed(0)} mm Hang Down`, 'vertical', 'left');
        createLeaderLine(hangdownDimX, boxBottomY, boxLeft, boxBottomY);
        createLeaderLine(hangdownDimX, hangdownBottomY, boxLeft, hangdownBottomY);
    }

    drawDimensionLine(coDimX, hangdownBottomY, coDimX, bottomY, `${calculatedCO.toFixed(0)} mm Clear Opening`, 'vertical', 'left');
    createLeaderLine(coDimX, hangdownBottomY, boxLeft, hangdownBottomY);
    createLeaderLine(coDimX, bottomY, guideX, bottomY);

    return svg;
}

function drawWeldGraphic(shaftDia, plateThickness, appliedTorque, capacity) {
    const container = dom['weld-graphic-container'];
    if (!container) return;
    container.innerHTML = '';

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");

    const width = 500;
    const height = 500;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    svg.style.width = "100%";
    svg.style.maxWidth = "450px";
    svg.style.height = "auto";
    svg.style.display = "block";
    svg.style.margin = "0 auto";

    const cx = 150;
    const cy = 150;
    const scale = 2.5;

    const defs = document.createElementNS(svgNS, 'defs');
    const marker = document.createElementNS(svgNS, 'marker');
    marker.setAttribute('id', 'weld-arrow');
    marker.setAttribute('viewBox', '0 0 10 10');
    marker.setAttribute('refX', '9');
    marker.setAttribute('refY', '5');
    marker.setAttribute('markerWidth', '6');
    marker.setAttribute('markerHeight', '6');
    marker.setAttribute('orient', 'auto');
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z');
    path.setAttribute('fill', '#e67e22');
    marker.appendChild(path);
    defs.appendChild(marker);
    svg.appendChild(defs);

    const discRadius = (shaftDia / 2 + 20) * scale;
    const plate = document.createElementNS(svgNS, 'circle');
    plate.setAttribute('cx', cx); plate.setAttribute('cy', cy);
    plate.setAttribute('r', discRadius);
    plate.setAttribute('fill', '#e9ecef');
    plate.setAttribute('stroke', '#adb5bd');
    svg.appendChild(plate);

    const shaftRadius = (shaftDia / 2) * scale;
    const shaft = document.createElementNS(svgNS, 'circle');
    shaft.setAttribute('cx', cx); shaft.setAttribute('cy', cy);
    shaft.setAttribute('r', shaftRadius);
    shaft.setAttribute('fill', '#95a5a6');
    shaft.setAttribute('stroke', '#343a40');
    svg.appendChild(shaft);

    const weld = document.createElementNS(svgNS, 'circle');
    weld.setAttribute('cx', cx); weld.setAttribute('cy', cy);
    weld.setAttribute('r', shaftRadius + 2);
    weld.setAttribute('fill', 'none');
    weld.setAttribute('stroke', '#e67e22');
    weld.setAttribute('stroke-width', '4');
    weld.setAttribute('stroke-dasharray', '5,3');
    svg.appendChild(weld);

    const arrowPath = document.createElementNS(svgNS, 'path');
    const arcR = shaftRadius + 15;
    const d = `M ${cx - arcR} ${cy} A ${arcR} ${arcR} 0 0 1 ${cx} ${cy - arcR}`;
    arrowPath.setAttribute('d', d);
    arrowPath.setAttribute('fill', 'none');
    arrowPath.setAttribute('stroke', '#e67e22');
    arrowPath.setAttribute('stroke-width', '3');
    arrowPath.setAttribute('marker-end', 'url(#weld-arrow)');
    svg.appendChild(arrowPath);

    const createText = (x, y, text, color = '#333', size = '12px', weight = 'normal') => {
        const t = document.createElementNS(svgNS, 'text');
        t.setAttribute('x', x); t.setAttribute('y', y);
        t.setAttribute('fill', color);
        t.setAttribute('font-family', 'sans-serif');
        t.setAttribute('font-size', size);
        t.setAttribute('font-weight', weight);
        t.textContent = text;
        svg.appendChild(t);
    };

    const infoX = 300;
    createText(infoX, 60, "Weld Stress Analysis", "#c92a7a", "16px", "bold");

    createText(infoX, 90, `Shaft: Ø${shaftDia} mm`);
    createText(infoX, 110, `Disc Thickness: ${plateThickness} mm`);

    const resultColor = (appliedTorque > capacity) ? "#d93025" : "#1e8e3e";

    createText(infoX, 150, "Capacity:", "#555", "12px");
    createText(infoX + 70, 150, `${capacity.toFixed(0)} Nm`, "#333", "12px", "bold");

    createText(infoX, 170, "Load:", "#555", "12px");
    createText(infoX + 70, 170, `${appliedTorque.toFixed(1)} Nm`, resultColor, "12px", "bold");

    createText(cx, cy - arcR - 10, "Rotational Force", "#e67e22", "10px", "bold");
    createText(cx, cy + discRadius + 20, "TOP VIEW (Shaft/Disc Weld)", "#555", "10px", "normal");

    if (shaftDia < 30) {
        createText(infoX, 230, "⚠️ Using sub-30mm shaft size", "#e67e22", "11px", "italic");
    }

    container.appendChild(svg);
}