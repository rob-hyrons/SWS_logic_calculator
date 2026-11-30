function syncSummaryForPrint() {
    const getSelText = (el) => (el && el.selectedIndex >= 0) ? el.options[el.selectedIndex].text : "Not Selected";

    document.getElementById('p-width').textContent = dom.width.value || "0";
    document.getElementById('p-width-type').textContent = getSelText(dom.widthType);
    document.getElementById('p-height').textContent = dom.height.value || "0";
    document.getElementById('p-lath').textContent = dom.useCustomLath.checked ? "Custom Weight" : getSelText(dom.lathType);
    document.getElementById('p-bottom-lath').textContent = getSelText(dom.bottomLathType);
    document.getElementById('p-guide').textContent = getSelText(dom.guideType);

    const shape = document.querySelector('input[name="axleShape"]:checked');
    document.getElementById('p-axle-shape').textContent = shape ? (shape.value.charAt(0).toUpperCase() + shape.value.slice(1)) : "Circular";

    document.getElementById('p-pc').textContent = dom.powderCoated.checked ? "Yes (+0.5 kg/m²)" : "No";

    if (document.getElementById('p-reverse-coil')) {
        document.getElementById('p-reverse-coil').textContent = dom.reverseCoil.checked && !dom.reverseCoil.disabled ? "Yes" : "No";
    }

    const slopeRow = document.getElementById('p-slope-row');
    if (dom.isSlopingBottomLath.checked) {
        slopeRow.style.display = "block";
        document.getElementById('p-slope-weight').textContent = document.getElementById('slope-weight').textContent;
    } else {
        slopeRow.style.display = "none";
    }
}

// --- DXF GENERATION HELPER FUNCTIONS (AC1009 / R12 COMPATIBILITY) ---
function getDxfHeader(minX, minY, maxX, maxY) {
    return [
        "0", "SECTION", "2", "HEADER",
        "9", "$ACADVER", "1", "AC1009",
        "9", "$EXTMIN", "10", minX.toFixed(3), "20", minY.toFixed(3), "30", "0.0",
        "9", "$EXTMAX", "10", maxX.toFixed(3), "20", maxY.toFixed(3), "30", "0.0",
        "0", "ENDSEC"
    ];
}

function getDxfTables() {
    return [
        "0", "SECTION", "2", "TABLES",
        "0", "TABLE", "2", "LAYER", "70", "6",
        "0", "LAYER", "2", "0", "70", "0", "62", "7", "6", "CONTINUOUS",
        "0", "LAYER", "2", "OUTLINE", "70", "0", "62", "7", "6", "CONTINUOUS",
        "0", "LAYER", "2", "AXLE", "70", "0", "62", "2", "6", "CONTINUOUS",
        "0", "LAYER", "2", "GUIDES", "70", "0", "62", "4", "6", "CONTINUOUS",
        "0", "LAYER", "2", "LATHS", "70", "0", "62", "7", "6", "CONTINUOUS",
        "0", "LAYER", "2", "DIMENSIONS", "70", "0", "62", "8", "6", "CONTINUOUS",
        "0", "ENDTAB",
        "0", "ENDSEC"
    ];
}

function addDxfRect(arr, x, y, w, h, layer) {
    addDxfLine(arr, x, y, x + w, y, layer);
    addDxfLine(arr, x + w, y, x + w, y + h, layer);
    addDxfLine(arr, x + w, y + h, x, y + h, layer);
    addDxfLine(arr, x, y + h, x, y, layer);
}

function addDxfCircle(arr, cx, cy, r, layer) {
    arr.push(
        "0", "CIRCLE", "8", layer,
        "10", cx.toFixed(3), "20", cy.toFixed(3), "30", "0.0",
        "40", r.toFixed(3)
    );
}

function addDxfLine(arr, x1, y1, x2, y2, layer) {
    arr.push(
        "0", "LINE", "8", layer,
        "10", x1.toFixed(3), "20", y1.toFixed(3), "30", "0.0",
        "11", x2.toFixed(3), "21", y2.toFixed(3), "31", "0.0"
    );
}

function addDxfText(arr, x, y, text, height, layer, align = 'left', rotation = 0) {
    arr.push(
        "0", "TEXT", "8", layer,
        "10", x.toFixed(3), "20", y.toFixed(3), "30", "0.0",
        "40", height.toFixed(3),
        "1", text,
        "50", rotation.toFixed(3)
    );
    if (align === 'center') {
        arr.push(
            "72", "4",
            "11", x.toFixed(3), "21", y.toFixed(3), "31", "0.0"
        );
    }
}

function addDxfDim(arr, startX, startY, endX, endY, label, offsetDist, layer) {
    const dx = endX - startX;
    const dy = endY - startY;
    const length = Math.sqrt(dx * dx + dy * dy);
    if (length === 0) return;

    const nx = -(dy / length);
    const ny = (dx / length);

    const dimStartX = startX + nx * offsetDist;
    const dimStartY = startY + ny * offsetDist;
    const dimEndX = endX + nx * offsetDist;
    const dimEndY = endY + ny * offsetDist;

    const sign = offsetDist >= 0 ? 1 : -1;
    const gap = 50 * sign;
    const ext = offsetDist + (50 * sign);

    addDxfLine(arr, startX + nx * gap, startY + ny * gap, startX + nx * ext, startY + ny * ext, layer);
    addDxfLine(arr, endX + nx * gap, endY + ny * gap, endX + nx * ext, endY + ny * ext, layer);

    addDxfLine(arr, dimStartX, dimStartY, dimEndX, dimEndY, layer);

    const tick = 40;
    addDxfLine(arr, dimStartX - tick, dimStartY - tick, dimStartX + tick, dimStartY + tick, layer);
    addDxfLine(arr, dimEndX - tick, dimEndY - tick, dimEndX + tick, dimEndY + tick, layer);

    let angleDeg = Math.atan2(dy, dx) * (180 / Math.PI);
    let textDirX = nx;
    let textDirY = ny;

    if (angleDeg > 90 || angleDeg <= -90) {
        angleDeg += 180;
        textDirX = -nx;
        textDirY = -ny;
    }

    const textPx = (dimStartX + dimEndX) / 2 + textDirX * 60 * sign;
    const textPy = (dimStartY + dimEndY) / 2 + textDirY * 60 * sign;

    addDxfText(arr, textPx, textPy, label, 70, layer, 'center', angleDeg);
}

function downloadDXF() {
    try {
        const width = parseFloat(dom['calculated-curtain-width'].textContent) || 0;
        const clearOpening = parseFloat(dom['calculated-clear-opening'].textContent) || 0;
        const overallWidth = parseFloat(dom['calculated-overall-width'].textContent) || 0;

        const inputHeight = parseFloat(dom.height.value) || 0;
        const hType = dom.heightType.value;
        const additionalAxle = parseFloat(dom.additionalLength.value) || 0;

        const lathIndex = dom.lathType.value;
        const bLathIndex = dom.bottomLathType.value;
        const axleIndex = dom.axleType.value;
        const guideIndex = dom.guideType.value;
        const endplateIndex = dom.endplateSelector.value;

        if (width === 0 || lathIndex === "" || axleIndex === "") {
            alert("Please ensure Width, Lath, and Axle are selected before exporting.");
            return;
        }

        const lath = lathData[lathIndex];
        const axle = axleData[axleIndex];
        const bLath = bottomLathData[bLathIndex];

        const lathH = parseFloat(lath['Compressed lath height']);
        const lathThick = parseFloat(lath['Thickness']) || 14;
        const bLathH = parseFloat(bLath['BLath height']) || 50;
        const numLaths = parseInt(dom['lath-count'].textContent) || 0;
        const axleDia = parseFloat(axle['Diameter']);

        const slopingData = (dom.isSlopingBottomLath && dom.isSlopingBottomLath.checked) ? getSlopingBottomData() : null;
        const hasVision = dom.addVision && dom.addVision.checked && visionCalcs;

        let hangdownValue = 50;
        if (bLath && bLath['Hangdown'] !== undefined) {
            hangdownValue = parseFloat(bLath['Hangdown']) || 50;
        }

        let guideWidth = 50;
        if (guideIndex !== "" && guideData[guideIndex]) {
            guideWidth = parseFloat(guideData[guideIndex]['Width']) || 50;
        }

        let endplateSize = 300;
        let epOffset = 0;
        if (endplateIndex !== "" && currentFilteredEndplates[endplateIndex]) {
            const ep = currentFilteredEndplates[endplateIndex];
            endplateSize = parseFloat(ep.Size) || 300;
            const offsetKey = Object.keys(ep).find(k => k.toLowerCase().trim() === 'offset');
            epOffset = offsetKey ? (parseFloat(ep[offsetKey]) || 0) : 0;
        }

        let floorToAxleCenter = inputHeight;
        if (hType === 'undersidePlate') floorToAxleCenter = inputHeight + (endplateSize / 2);
        else if (hType === 'topPlate') floorToAxleCenter = inputHeight - (endplateSize / 2);
        else if (hType === 'bottomHangdown') floorToAxleCenter = inputHeight + hangdownValue + (endplateSize / 2);

        let dxfBody = [];
        dxfBody.push("0", "SECTION", "2", "ENTITIES");

        const addHatch = (arr, x, y, w, h, layer) => {
            const spacing = 15;
            for (let i = spacing; i < (w + h); i += spacing) {
                let x1 = x + Math.max(0, i - h);
                let y1 = y + Math.min(i, h);
                let x2 = x + Math.min(i, w);
                let y2 = y + Math.max(0, i - w);
                addDxfLine(arr, x1, y1, x2, y2, layer);
            }
        };

        const axleY = floorToAxleCenter;
        const totalAxleWidth = width + additionalAxle;

        const curtainLeftX = -(width / 2);
        const curtainRightX = (width / 2);
        const coLeft = -(clearOpening / 2);
        const coRight = (clearOpening / 2);
        const guideLeftOut = coLeft - guideWidth;
        const guideRightOut = coRight + guideWidth;
        const ovLeft = -(overallWidth / 2);
        const ovRight = (overallWidth / 2);
        const axleXStart = -(totalAxleWidth / 2);

        addDxfText(dxfBody, 0, -400, "FRONT VIEW", 150, "OUTLINE", "center");

        const epY = axleY - (endplateSize / 2);
        if (epOffset > 0) {
            addDxfRect(dxfBody, ovLeft, epY, epOffset, endplateSize, "AXLE");
            addDxfRect(dxfBody, guideRightOut, epY, epOffset, endplateSize, "AXLE");
        }
        addDxfRect(dxfBody, axleXStart, axleY - (axleDia / 2), totalAxleWidth, axleDia, "AXLE");
        addDxfLine(dxfBody, axleXStart - 100, axleY, axleXStart + totalAxleWidth + 100, axleY, "DIMENSIONS");

        addDxfRect(dxfBody, guideLeftOut, 0, guideWidth, floorToAxleCenter, "GUIDES");
        addDxfRect(dxfBody, coRight, 0, guideWidth, floorToAxleCenter, "GUIDES");

        let currentY = 0;
        if (slopingData) {
            const slY = slopingData.leftH, srY = slopingData.rightH, maxS = slopingData.maxH;
            addDxfLine(dxfBody, curtainLeftX, maxS, curtainRightX, maxS, "LATHS");
            addDxfLine(dxfBody, curtainRightX, maxS, curtainRightX, maxS - srY, "LATHS");
            addDxfLine(dxfBody, curtainRightX, maxS - srY, curtainLeftX, maxS - slY, "LATHS");
            addDxfLine(dxfBody, curtainLeftX, maxS - slY, curtainLeftX, maxS, "LATHS");
            currentY = maxS;
        }
        addDxfRect(dxfBody, curtainLeftX, currentY, width, bLathH, "LATHS");
        currentY += bLathH;

        if (hasVision) {
            const vo = visionCalcs;
            const visH = parseFloat(vo.visionLath['Compressed lath height']);

            for (let i = 0; i < vo.numLathsBelow; i++) {
                addDxfRect(dxfBody, curtainLeftX, currentY, width, lathH, "LATHS");
                currentY += lathH;
            }

            const vStart = currentY;
            for (let i = 0; i < vo.numLathsVision; i++) {
                addDxfRect(dxfBody, curtainLeftX, currentY, width, visH, "LATHS");
                addHatch(dxfBody, curtainLeftX, currentY, width, visH, "DIMENSIONS");
                currentY += visH;
            }
            const vEnd = currentY;

            for (let i = 0; i < vo.numLathsAbove; i++) {
                if (currentY + lathH > axleY - (axleDia / 2)) break;
                addDxfRect(dxfBody, curtainLeftX, currentY, width, lathH, "LATHS");
                currentY += lathH;
            }

            addDxfDim(dxfBody, curtainLeftX, 0, curtainLeftX, vStart, `Vision Start (${vStart.toFixed(0)} mm)`, 350, "DIMENSIONS");
            addDxfDim(dxfBody, curtainLeftX, vStart, curtainLeftX, vEnd, `Vision Panel (${(vEnd - vStart).toFixed(0)} mm)`, 350, "DIMENSIONS");
        } else {
            for (let i = 0; i < numLaths; i++) {
                if (currentY + lathH > axleY - (axleDia / 2)) break;
                addDxfRect(dxfBody, curtainLeftX, currentY, width, lathH, "LATHS");
                currentY += lathH;
            }
        }

        addDxfDim(dxfBody, guideRightOut, 0, guideRightOut, floorToAxleCenter, `${floorToAxleCenter.toFixed(0)} mm to Center of Axle`, -250, "DIMENSIONS");

        const planY = -1500;

        addDxfText(dxfBody, 0, planY - 800, "PLAN VIEW", 150, "OUTLINE", "center");

        addDxfRect(dxfBody, ovLeft, planY - endplateSize, epOffset, endplateSize, "AXLE");
        addDxfRect(dxfBody, guideRightOut, planY - endplateSize, epOffset, endplateSize, "AXLE");

        addDxfRect(dxfBody, guideLeftOut, planY - 60, guideWidth, 60, "GUIDES");
        addDxfRect(dxfBody, coRight, planY - 60, guideWidth, 60, "GUIDES");
        addDxfRect(dxfBody, curtainLeftX, planY - 30 - (lathThick / 2), width, lathThick, "LATHS");

        addDxfDim(dxfBody, coLeft, planY, coRight, planY, `Clear Opening (${clearOpening.toFixed(0)} mm)`, -150, "DIMENSIONS");
        addDxfDim(dxfBody, curtainLeftX, planY, curtainRightX, planY, `Curtain Width (${width.toFixed(0)} mm)`, -350, "DIMENSIONS");
        addDxfDim(dxfBody, ovLeft, planY, ovRight, planY, `Overall Width (Reveal) (${overallWidth.toFixed(0)} mm)`, -550, "DIMENSIONS");

        if (epOffset > 0) {
            addDxfDim(dxfBody, ovLeft, planY + 60, guideLeftOut, planY + 60, `Offset (${epOffset.toFixed(0)} mm)`, 150, "DIMENSIONS");
            addDxfDim(dxfBody, guideRightOut, planY + 60, ovRight, planY + 60, `Offset (${epOffset.toFixed(0)} mm)`, 150, "DIMENSIONS");
        }

        const sectX = (width / 2) + 1200;
        const epSectLeft = sectX;
        const epSectTop = axleY + (endplateSize / 2);
        const epSectBottom = axleY - (endplateSize / 2);
        const hangdownBottomY = epSectBottom - hangdownValue;
        const maxCoil = parseFloat(dom['max-coil-diameter'].textContent) || (axleDia + 100);

        addDxfText(dxfBody, sectX + (endplateSize / 2), -400, "SIDE VIEW / SECTION", 150, "OUTLINE", "center");

        addDxfLine(dxfBody, sectX, 0, sectX, epSectTop + 200, "OUTLINE");
        addDxfRect(dxfBody, epSectLeft, 0, guideWidth, epSectBottom, "GUIDES");

        addDxfRect(dxfBody, epSectLeft, epSectBottom, endplateSize, endplateSize, "AXLE");
        addDxfCircle(dxfBody, epSectLeft + (endplateSize / 2), axleY, axleDia / 2, "AXLE");
        addDxfCircle(dxfBody, epSectLeft + (endplateSize / 2), axleY, maxCoil / 2, "LATHS");
        addDxfRect(dxfBody, epSectLeft + (guideWidth / 2) - (lathThick / 2), hangdownBottomY, lathThick, (axleY - hangdownBottomY), "LATHS");

        const rightRefX = epSectLeft + endplateSize;

        addDxfDim(dxfBody, epSectLeft, hangdownBottomY, epSectLeft, epSectBottom, `${hangdownValue.toFixed(0)} mm Hang Down`, 150, "DIMENSIONS");
        addDxfDim(dxfBody, epSectLeft, 0, epSectLeft, hangdownBottomY, `${hangdownBottomY.toFixed(0)} mm Clear Opening`, 350, "DIMENSIONS");

        addDxfDim(dxfBody, rightRefX, epSectBottom, rightRefX, epSectTop, `${endplateSize.toFixed(0)} mm`, -150, "DIMENSIONS");
        addDxfDim(dxfBody, rightRefX, 0, rightRefX, epSectBottom, `${epSectBottom.toFixed(0)} mm to Underside`, -350, "DIMENSIONS");
        addDxfDim(dxfBody, rightRefX, 0, rightRefX, epSectTop, `${epSectTop.toFixed(0)} mm to Top`, -550, "DIMENSIONS");

        dxfBody.push("0", "ENDSEC");

        const minX = ovLeft - 500, maxX = sectX + 2500, minY = planY - 1500, maxY = epSectTop + 500;
        let fullDxf = [].concat(getDxfHeader(minX, minY, maxX, maxY), getDxfTables(), dxfBody, ["0", "EOF"]);

        const blob = new Blob([fullDxf.join('\r\n') + '\r\n'], { type: 'application/dxf' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `Shutter_${width.toFixed(0)}x${inputHeight.toFixed(0)}.dxf`;
        link.click();

    } catch (err) {
        console.error("DXF Error:", err);
    }
}

function downloadIFC() {
    try {
        const curtainWidthText = dom['calculated-curtain-width'] ? dom['calculated-curtain-width'].textContent : "0";
        const overallWidthText = dom['calculated-overall-width'] ? dom['calculated-overall-width'].textContent : "0";
        const clearOpeningText = dom['calculated-clear-opening'] ? dom['calculated-clear-opening'].textContent : "0";
        const heightVal = dom.height ? dom.height.value : "0";

        const curtainWidth = (parseFloat(curtainWidthText) || 0) / 1000;
        const overallWidth = (parseFloat(overallWidthText) || 0) / 1000;
        const clearOpening = (parseFloat(clearOpeningText) || 0) / 1000;
        const height = (parseFloat(heightVal) || 0) / 1000;

        if (curtainWidth <= 0 || height <= 0) {
            alert("Please enter a valid Width and Height in the calculator first.");
            return;
        }

        const lathIndex = dom.lathType ? dom.lathType.value : "";
        const lath = (lathIndex !== "" && lathData[lathIndex]) ? lathData[lathIndex] : { Thickness: 14, Name: "Standard" };
        const thick = (parseFloat(lath['Thickness']) || 14) / 1000;

        const epIdx = dom.endplateSelector ? dom.endplateSelector.value : "";
        let epSize = 0.3;
        if (epIdx !== "" && typeof currentFilteredEndplates !== 'undefined' && currentFilteredEndplates[epIdx]) {
            epSize = (parseFloat(currentFilteredEndplates[epIdx].Size) || 300) / 1000;
        }

        const gIdx = dom.guideType ? dom.guideType.value : "";
        let gWidth = 0.065;
        let gLabel = "Guide";
        if (gIdx !== "" && typeof guideData !== 'undefined' && guideData[gIdx]) {
            const gWidthCalc = parseFloat(guideData[gIdx].Width);
            if (!isNaN(gWidthCalc)) gWidth = gWidthCalc / 1000;
            gLabel = guideData[gIdx].Name || "Guide";
        }
        const gDepth = 0.034;

        const xPosDist = (clearOpening / 2) + (gWidth / 2);
        const yPosOffset = -((epSize / 2) - (gDepth / 2));
        const gHeight = height - (epSize / 2);

        const weight = dom['weight-kg'] ? dom['weight-kg'].textContent : "0";
        const motor = dom['motor-name'] ? dom['motor-name'].textContent : "N/A";

        function createStepGuid() {
            const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$";
            let guid = "";
            for (let i = 0; i < 22; i++) guid += chars.charAt(Math.floor(Math.random() * chars.length));
            return guid;
        }

        const timestamp = new Date().toISOString().replace(/[-:T]/g, "").split(".")[0];

        let ifc = `ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('SWS Shutter Assembly'),'2;1');
FILE_NAME('SWS_Export_${timestamp}.ifc','${new Date().toISOString()}',('SWS'),('SWS'),'Calculator','SWS Calc','');
FILE_SCHEMA(('IFC2X3'));
ENDSEC;
DATA;
#1=IFCPERSON($,'Calculator',$,$,$,$,$,$);
#2=IFCORGANIZATION($,'SWS',$,$,$);
#3=IFCPERSONANDORGANIZATION(#1,#2,$);
#4=IFCAPPLICATION(#2,'1.0','SWS Calculator','SWS_Calc');
#5=IFCOWNERHISTORY(#3,#4,$,.ADDED.,$,$,$,${Math.floor(Date.now() / 1000)});
#6=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRES.);
#7=IFCUNITASSIGNMENT((#6));

/* --- Geometric Context --- */
#10=IFCPROJECT('${createStepGuid()}',#5,'SWS Shutter',$,$,$,$,(#20),#7);
#20=IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,#21,#22);
#21=IFCAXIS2PLACEMENT3D(#23,#24,#25);
#22=IFCDIRECTION((0.,1.,0.));
#23=IFCCARTESIANPOINT((0.,0.,0.));
#24=IFCDIRECTION((0.,0.,1.));
#25=IFCDIRECTION((1.,0.,0.));

#30=IFCSITE('${createStepGuid()}',#5,'Site',$,$,#21,$,$,.ELEMENT.,$,$,$,$,$);
#40=IFCBUILDING('${createStepGuid()}',#5,'Building',$,$,#21,$,$,.ELEMENT.,$,$,$);
#50=IFCBUILDINGSTOREY('${createStepGuid()}',#5,'Level 0',$,$,#21,$,$,.ELEMENT.,0.);

/* Directions and Points reused to keep file clean */
#90=IFCDIRECTION((0.,0.,1.));
#91=IFCCARTESIANPOINT((0.,0.,0.));
#92=IFCCARTESIANPOINT((0.,0.));

/* --- 1. THE CURTAIN --- */
#100=IFCBUILDINGELEMENTPROXY('${createStepGuid()}',#5,'Curtain',$,$,#101,#110,$,$);
#101=IFCLOCALPLACEMENT($,#102);
#102=IFCAXIS2PLACEMENT3D(#103,$,$);
#103=IFCCARTESIANPOINT((0., ${yPosOffset.toFixed(4)}, 0.));
#110=IFCPRODUCTDEFINITIONSHAPE($,$,(#111));
#111=IFCSHAPEREPRESENTATION(#20,'Body','SweptSolid',(#112));
#112=IFCEXTRUDEDAREASOLID(#113,#114,#90,${height.toFixed(4)});
#113=IFCRECTANGLEPROFILEDEF(.AREA.,'Curtain_Profile',#115,${curtainWidth.toFixed(4)},${thick.toFixed(4)});
#114=IFCAXIS2PLACEMENT3D(#91,$,$);
#115=IFCAXIS2PLACEMENT2D(#92,$);

/* --- 2. THE HEADBOX --- */
#200=IFCBUILDINGELEMENTPROXY('${createStepGuid()}',#5,'Headbox',$,$,#201,#210,$,$);
#201=IFCLOCALPLACEMENT($,#202);
#202=IFCAXIS2PLACEMENT3D(#203,$,$);
#203=IFCCARTESIANPOINT((0., 0., ${(height - (epSize / 2)).toFixed(4)}));
#210=IFCPRODUCTDEFINITIONSHAPE($,$,(#211));
#211=IFCSHAPEREPRESENTATION(#20,'Body','SweptSolid',(#212));
#212=IFCEXTRUDEDAREASOLID(#213,#114,#90,${epSize.toFixed(4)});
#213=IFCRECTANGLEPROFILEDEF(.AREA.,'Box_Profile',#115,${overallWidth.toFixed(4)},${epSize.toFixed(4)});

/* --- 3. GUIDE LEFT --- */
#300=IFCBUILDINGELEMENTPROXY('${createStepGuid()}',#5,'Guide Left','${gLabel}',$,#301,#310,$,$);
#301=IFCLOCALPLACEMENT($,#302);
#302=IFCAXIS2PLACEMENT3D(#303,$,$);
#303=IFCCARTESIANPOINT((- ${xPosDist.toFixed(4)}, ${yPosOffset.toFixed(4)}, 0.)); 
#310=IFCPRODUCTDEFINITIONSHAPE($,$,(#311));
#311=IFCSHAPEREPRESENTATION(#20,'Body','SweptSolid',(#312));
#312=IFCEXTRUDEDAREASOLID(#313,#114,#90,${gHeight.toFixed(4)});
#313=IFCRECTANGLEPROFILEDEF(.AREA.,'G_L_Profile',#115,${gWidth.toFixed(4)},${gDepth.toFixed(4)});

/* --- 4. GUIDE RIGHT --- */
#400=IFCBUILDINGELEMENTPROXY('${createStepGuid()}',#5,'Guide Right','${gLabel}',$,#401,#410,$,$);
#401=IFCLOCALPLACEMENT($,#402);
#402=IFCAXIS2PLACEMENT3D(#403,$,$);
#403=IFCCARTESIANPOINT((${xPosDist.toFixed(4)}, ${yPosOffset.toFixed(4)}, 0.)); 
#410=IFCPRODUCTDEFINITIONSHAPE($,$,(#411));
#411=IFCSHAPEREPRESENTATION(#20,'Body','SweptSolid',(#412));
#412=IFCEXTRUDEDAREASOLID(#413,#114,#90,${gHeight.toFixed(4)});
#413=IFCRECTANGLEPROFILEDEF(.AREA.,'G_R_Profile',#115,${gWidth.toFixed(4)},${gDepth.toFixed(4)});

/* Structure & Parameters */
#500=IFCRELCONTAINEDINSPATIALSTRUCTURE('${createStepGuid()}',#5,$,$,(#100,#200,#300,#400),#50);
#501=IFCRELAGGREGATES('${createStepGuid()}',#5,$,$,#10,(#30));
#502=IFCRELAGGREGATES('${createStepGuid()}',#5,$,$,#30,(#40));
#503=IFCRELAGGREGATES('${createStepGuid()}',#5,$,$,#40,(#50));

#600=IFCPROPERTYSET('${createStepGuid()}',#5,'Technical_Specs',$,(#601,#602,#603));
#601=IFCPROPERTYSINGLEVALUE('System Weight','',IFCLABEL('${weight} kg'),$);
#602=IFCPROPERTYSINGLEVALUE('Lath','',IFCLABEL('${lath.Name}'),$);
#603=IFCPROPERTYSINGLEVALUE('Motor','',IFCLABEL('${motor}'),$);
#610=IFCRELDEFINESBYPROPERTIES('${createStepGuid()}',#5,$,$,(#100,#200,#300,#400),#600);

ENDSEC;
END-ISO-10303-21;`;

        const blob = new Blob([ifc], { type: 'application/octet-stream' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `SWS_Shutter_BIM.ifc`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

    } catch (err) {
        console.error("BIM Export Error: ", err);
        alert("BIM Export failed. Technical details: " + err.message);
    }
}

function exportConfigurationJson() {
    const inputData = {
        width_mm: parseFloat(dom.width.value),
        width_type: dom.widthType.options[dom.widthType.selectedIndex]?.text,
        height_mm: parseFloat(dom.height.value),
        height_reference: dom.heightType.options[dom.heightType.selectedIndex]?.text,
        lath_type: dom.lathType.options[dom.lathType.selectedIndex]?.text,
        bottom_lath: dom.bottomLathType.options[dom.bottomLathType.selectedIndex]?.text,
        powder_coated: dom.powderCoated.checked,
        reverse_coil: dom.reverseCoil.checked,
        sloping_bottom: dom.isSlopingBottomLath.checked
    };

    const resultsData = {
        total_weight_kg: dom['weight-kg'].textContent,
        torque_weight_kg: dom['torque-weight-kg'].textContent,
        endlock_weight_kg: dom['endlock-weight'].textContent,
        curtain_area_m2: dom['curtain-area'].textContent,
        max_torque_required_nm: dom['max-torque'].textContent,
        total_revolutions: dom['total-revolutions'].textContent,
        opening_time_seconds: dom['opening-time'].textContent,
        max_coil_diameter_mm: dom['max-coil-diameter'].textContent
    };

    const axleDataExport = {
        selected_axle: dom.axleType.options[dom.axleType.selectedIndex]?.text,
        axle_length_mm: dom['total-axle-length'].textContent,
        axle_weight_kg: dom['axle-weight'].textContent,
        deflection_mm: dom['axle-deflection'].textContent,
        deflection_ratio: dom['deflection-ratio'].textContent,
        safety_factor: dom['axle-safety-factor'].textContent,
        weld_status: dom['weld-status']?.textContent || "N/A"
    };

    const requiredTorque = parseFloat(dom['max-torque'].textContent) || 0;
    const motorRecommendations = currentFilteredMotors.map(m => {
        const tMin = parseFloat(m['Torque (Nm) min']) || 0;
        const tMax = parseFloat(m['Torque (Nm) max']) || 0;
        return {
            name: m.Name,
            torque_range: `${tMin}-${tMax} Nm`,
            rpm: m.RPM,
            manufacturer: m.Manufacturer,
            status: (requiredTorque >= tMin && requiredTorque <= tMax) ? "PASS" : "FAIL"
        };
    });

    const exportObject = {
        export_timestamp: new Date().toISOString(),
        calculator_id: `SHUTTER-${inputData.width_mm}x${inputData.height_mm}`,
        inputs: inputData,
        outputs: resultsData,
        axle_analysis: axleDataExport,
        motor_selection: {
            currently_selected: dom['motor-name'].textContent,
            available_motors_in_class: motorRecommendations
        },
        safety_brake: {
            name: dom['safety-brake-name'].textContent,
            capacity: dom['safety-brake-capacity'].textContent,
            barrel_speed_rpm: dom['actual-barrel-speed'].textContent
        }
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportObject, null, 4));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `SWS_Config_${inputData.width_mm}x${inputData.height_mm}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
}