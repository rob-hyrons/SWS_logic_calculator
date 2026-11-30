function getLathWithCustomWeight() {
    let selectedLath = lathData[dom.lathType.value];
    if (!selectedLath) return null;
    if (dom.useCustomLath.checked) {
        const customWeight = parseFloat(dom.customLathWeight.value);
        if (!isNaN(customWeight) && customWeight > 0) {
            let customLath = { ...selectedLath };
            const weightKey = Object.keys(customLath).find(k => k.toLowerCase().trim() === 'kgs/ m2');
            if (weightKey) { customLath[weightKey] = customWeight; } else { customLath['Kgs/ m2'] = customWeight; }
            return customLath;
        }
    }
    return selectedLath;
}

function getCalculatedWidths() {
    const inputWidth = parseFloat(dom.width.value) || 0;
    const widthType = dom.widthType.value;
    const selectedGuideIndex = dom.guideType.value;
    const selectedEndplateIndex = dom.endplateSelector.value;

    let curtainWidth = 0, clearOpening = 0, overallWidth = 0;
    let epOffset = 0;
    let epSize = 0;

    if (selectedEndplateIndex !== "" &&
        currentFilteredEndplates &&
        currentFilteredEndplates[selectedEndplateIndex]) {

        const ep = currentFilteredEndplates[selectedEndplateIndex];
        const offsetKey = Object.keys(ep).find(k => k.toLowerCase().trim() === 'offset');
        const sizeKey = Object.keys(ep).find(k => k.toLowerCase().trim() === 'size');
        epOffset = offsetKey ? (parseFloat(ep[offsetKey]) || 0) : 0;
        epSize = sizeKey ? (parseFloat(ep[sizeKey]) || 0) : 0;
    }

    if (selectedGuideIndex !== "" && guideData[selectedGuideIndex]) {
        const guide = guideData[selectedGuideIndex];
        const penetrationKey = Object.keys(guide).find(k => k.toLowerCase().trim() === 'penetration');
        const widthKey = Object.keys(guide).find(k => k.toLowerCase().trim() === 'width');
        const guidePenetration = parseFloat(guide[penetrationKey]) || 0;
        const guideWidth = parseFloat(guide[widthKey]) || 0;

        if (widthType === 'overall') {
            overallWidth = inputWidth;
            clearOpening = overallWidth - (2 * guideWidth) - (2 * epOffset);
            curtainWidth = clearOpening + (2 * guidePenetration);
        } else if (widthType === 'clearOpening') {
            clearOpening = inputWidth;
            overallWidth = clearOpening + (2 * guideWidth) + (2 * epOffset);
            curtainWidth = clearOpening + (2 * guidePenetration);
        } else if (widthType === 'curtainWidth') {
            curtainWidth = inputWidth;
            clearOpening = curtainWidth - (2 * guidePenetration);
            overallWidth = clearOpening + (2 * guideWidth) + (2 * epOffset);
        }
    } else {
        curtainWidth = inputWidth; clearOpening = inputWidth; overallWidth = inputWidth;
    }

    dom['calculated-curtain-width'].textContent = curtainWidth.toFixed(0);
    dom['calculated-clear-opening'].textContent = clearOpening.toFixed(0);
    dom['calculated-overall-width'].textContent = overallWidth.toFixed(0);

    return { curtainWidth, clearOpening, overallWidth, epOffset, epSize };
}

function updateAllCalculations() {
    if (lathData.length === 0) { return; }

    const calculatedWidths = getCalculatedWidths();
    const curtainWidth = calculatedWidths.curtainWidth;

    // 1. DYNAMIC FILTERS
    filterLathDropdownByWidth(curtainWidth);
    filterBottomLathDropdown(dom.lathType.value);
    filterGuideDropdown(dom.lathType.value);
    filterEndlockDropdown(dom.lathType.value);

    const effectiveLath = getLathWithCustomWeight();

    // --- REVERSE COIL CHECK ---
    if (effectiveLath && dom.reverseCoil) {
        const revKey = Object.keys(effectiveLath).find(k => k.toLowerCase().trim() === 'reversible');
        const isReversible = revKey && String(effectiveLath[revKey]).toLowerCase().trim() === 'yes';

        dom.reverseCoil.disabled = !isReversible;

        if (!isReversible && dom.reverseCoil.checked) {
            dom.reverseCoil.checked = false;
        }
    }

    // 2. IMAGE DISPLAY LOGIC
    const lathImageContainer = document.getElementById('lath-image-container');
    const lathImageDisplay = document.getElementById('lathImageDisplay');
    if (effectiveLath) {
        const selectedLathName = effectiveLath['Name'];
        if (lathImageMap.has(selectedLathName)) {
            lathImageDisplay.src = lathImageMap.get(selectedLathName);
            lathImageContainer.style.display = dom.useCustomLath.checked ? 'none' : 'block';
        } else { lathImageContainer.style.display = 'none'; }
    } else { lathImageContainer.style.display = 'none'; }

    const blContainer = document.getElementById('bottom-lath-image-container');
    const blDisplay = document.getElementById('bottomLathImageDisplay');
    const selectedBL = bottomLathData[dom.bottomLathType.value];
    if (selectedBL) {
        const blNameKey = Object.keys(selectedBL).find(k => k.toLowerCase().trim() === 'bottom lath name');
        const blName = selectedBL[blNameKey];
        if (bottomLathImageMap.has(blName)) {
            blDisplay.src = bottomLathImageMap.get(blName);
            blContainer.style.display = 'block';
        } else { blContainer.style.display = 'none'; }
    } else { blContainer.style.display = 'none'; }

    const guideContainer = document.getElementById('guide-image-container');
    const guideDisplay = document.getElementById('guideImageDisplay');
    const selectedG = guideData[dom.guideType.value];
    if (selectedG) {
        const gNameKey = Object.keys(selectedG).find(k => k.toLowerCase().trim() === 'name');
        const gName = selectedG[gNameKey];
        if (guideImageMap.has(gName)) {
            guideDisplay.src = guideImageMap.get(gName);
            guideContainer.style.display = 'block';
        } else { guideContainer.style.display = 'none'; }
    } else { guideContainer.style.display = 'none'; }

    const visionLathImageContainer = document.getElementById('vision-lath-image-container');
    const visionLathImageDisplay = document.getElementById('visionLathImageDisplay');
    if (dom.addVision && dom.addVision.checked) {
        const selectedVisionLathIndex = dom.visionLathType.value;
        if (selectedVisionLathIndex && lathData[selectedVisionLathIndex]) {
            const selectedVisionLathName = lathData[selectedVisionLathIndex]['Name'];
            if (lathImageMap.has(selectedVisionLathName)) {
                visionLathImageDisplay.src = lathImageMap.get(selectedVisionLathName);
                visionLathImageContainer.style.display = 'block';
            } else { visionLathImageContainer.style.display = 'none'; }
        } else { visionLathImageContainer.style.display = 'none'; }
    } else { visionLathImageContainer.style.display = 'none'; }

    // 3. WIDTH VALIDATION WARNING
    const widthWarningDiv = dom['width-warning'];
    if (effectiveLath) {
        const maxWidthKey = Object.keys(effectiveLath).find(k => k.toLowerCase().trim() === 'max width');
        const maxWidth = maxWidthKey ? parseFloat(effectiveLath[maxWidthKey]) : 0;
        if (maxWidth > 0 && curtainWidth > maxWidth && !dom.useCustomLath.checked) {
            widthWarningDiv.textContent = `Warning: Calculated curtain width (${curtainWidth.toFixed(0)} mm) exceeds the maximum of ${maxWidth} mm for this lath type.`;
            widthWarningDiv.style.display = 'block';
        } else { widthWarningDiv.style.display = 'none'; }
    } else { widthWarningDiv.style.display = 'none'; }

    // 4. CORE CALCULATIONS
    if (axleData.length === 0 || safetyBrakeData.length === 0) {
        drawDeflectionGraphic(0, 0); drawAxleCrossSection(null); calculateSafetyBrakeSelection();
        if (typeof drawShutterGraphic === 'function') drawShutterGraphic();
        return;
    }

    const inputHeight = parseFloat(dom.height.value) || 0;
    const hType = dom.heightType ? dom.heightType.value : 'axleCenter';

    let epSize = 300;
    if (dom.endplateSelector && dom.endplateSelector.value !== "" && typeof currentFilteredEndplates !== 'undefined' && currentFilteredEndplates[dom.endplateSelector.value]) {
        epSize = parseFloat(currentFilteredEndplates[dom.endplateSelector.value].Size) || 300;
    }

    let hangdownValue = 50;
    const selectedBottomLath = bottomLathData[dom.bottomLathType.value];
    const bottomLathHeight = selectedBottomLath ? (parseFloat(selectedBottomLath['BLath height']) || 0) : 0;

    if (selectedBottomLath) {
        const hdKey = Object.keys(selectedBottomLath).find(k => k.toLowerCase().trim() === 'hangdown');
        if (hdKey && selectedBottomLath[hdKey] !== undefined) hangdownValue = parseFloat(selectedBottomLath[hdKey]) || 50;
    }

    let floorToAxleCenter = inputHeight;
    if (hType === 'undersidePlate') floorToAxleCenter = inputHeight + (epSize / 2);
    else if (hType === 'topPlate') floorToAxleCenter = inputHeight - (epSize / 2);
    else if (hType === 'bottomHangdown') floorToAxleCenter = inputHeight + hangdownValue + (epSize / 2);

    const travelHeight = floorToAxleCenter - bottomLathHeight;

    const estCurtainProps = calculateCurtainProperties(effectiveLath, selectedBottomLath, null, curtainWidth, floorToAxleCenter);
    const { bestAxle: tempAxle } = findAndSetBestAxle(estCurtainProps.totalWeight, curtainWidth, false);

    const finalCurtainProps = calculateCurtainProperties(effectiveLath, selectedBottomLath, tempAxle, curtainWidth, floorToAxleCenter);
    const { totalWeight, torqueWeight, visionData, endlockOffsets } = finalCurtainProps;
    visionCalcs = visionData;

    calculateMotorRecommendation(torqueWeight, effectiveLath, tempAxle, travelHeight, curtainWidth);
    calculateEndplateRecommendation();
    calculateSafetyBrakeSelection();

    const { deflection, totalLength, bestAxle } = findAndSetBestAxle(totalWeight, curtainWidth, true);
    drawDeflectionGraphic(totalLength, deflection);

    // 5. GRAPHICS & TAB UPDATES
    const selectedEndplateIndex = dom.endplateSelector.value;
    const selectedEndplate = (selectedEndplateIndex !== "" && currentFilteredEndplates[selectedEndplateIndex]) ? currentFilteredEndplates[selectedEndplateIndex] : null;

    const selectedGuideIndex = dom.guideType.value;
    const selectedGuide = (selectedGuideIndex !== "" && guideData[selectedGuideIndex]) ? guideData[selectedGuideIndex] : null;

    if (typeof drawShutterGraphic === 'function') {
        drawShutterGraphic(curtainWidth, parseFloat(dom.additionalLength.value), parseInt(dom['lath-count'].textContent), effectiveLath, selectedBottomLath, bestAxle, selectedEndplate, selectedGuide, visionData, endlockOffsets, floorToAxleCenter);
    }
    if (typeof drawTopDownWidthGraphic === 'function') {
        drawTopDownWidthGraphic(calculatedWidths, selectedGuide, effectiveLath, parseFloat(dom.additionalLength.value));
    }

    updateWicketCalculationsAndGraphic(endlockOffsets, curtainWidth, floorToAxleCenter);
    updateChainCalculations();
    updateWeldCalculations();

    if (dom.isSlopingBottomLath && dom.isSlopingBottomLath.checked && typeof drawSlopingLathGraphics === 'function') {
        drawSlopingLathGraphics();
    }

    // 6. POPULATE PDF SUMMARY & PRINT PAGE
    syncSummaryForPrint();

    const getSelText = (el) => el.selectedIndex >= 0 ? el.options[el.selectedIndex].text : "None Selected";
    if (document.getElementById('p-width')) document.getElementById('p-width').textContent = dom.width.value || "0";
    if (document.getElementById('p-width-type')) document.getElementById('p-width-type').textContent = getSelText(dom.widthType);
    if (document.getElementById('p-height')) document.getElementById('p-height').textContent = dom.height.value || "0";
    if (document.getElementById('p-lath')) document.getElementById('p-lath').textContent = getSelText(dom.lathType);
    if (document.getElementById('p-bottom-lath')) document.getElementById('p-bottom-lath').textContent = getSelText(dom.bottomLathType);
    if (document.getElementById('p-guide')) document.getElementById('p-guide').textContent = getSelText(dom.guideType);

    const shapeInput = document.querySelector('input[name="axleShape"]:checked');
    if (document.getElementById('p-axle-shape')) document.getElementById('p-axle-shape').textContent = shapeInput ? shapeInput.nextElementSibling.textContent : "Circular";
    if (document.getElementById('p-pc')) document.getElementById('p-pc').textContent = dom.powderCoated.checked ? "Yes" : "No";
}

function calculateCurtainProperties(lath, bottomLath, axle, curtainWidth, passedFloorToAxleCenter) {
    const visionEnabled = dom.addVision.checked;

    if (visionEnabled && dom.visionLathType && dom.visionLathType.value !== "") {
        return calculateVisionCurtainProperties(lath, bottomLath, axle, curtainWidth, passedFloorToAxleCenter);
    }

    const floorToAxleCenter = passedFloorToAxleCenter || parseFloat(dom.height.value) || 0;

    if (!lath || !bottomLath || floorToAxleCenter <= 0) {
        dom['lath-count'].textContent = '0'; dom['laths-to-lift'].textContent = '0';
        dom['weight-kg'].textContent = '0.00'; dom['torque-weight-kg'].textContent = '0.00';
        dom['curtain-height-extended'].textContent = '0'; dom['curtain-height-compressed'].textContent = '0';
        dom['curtain-area'].textContent = '0.00'; dom['lifted-curtain-area'].textContent = '0.00';
        if (dom['vision-percentage-para']) dom['vision-percentage-para'].style.display = 'none';
        if (dom['vision-area-m2-para']) dom['vision-area-m2-para'].style.display = 'none';
        dom['endlock-weight'].textContent = '0.00';
        return { totalWeight: 0, torqueWeight: 0, travelHeight: 0, fullCurtainLength: 0, visionData: null, endlockOffsets: { cast: 0, wind: 0 } };
    }
    const lathCompressedHeight = parseFloat(lath['Compressed lath height']);
    const uncompressedLathHeight = parseFloat(lath['uncompressed lath height']);
    const bottomLathHeight = parseFloat(bottomLath['BLath height']) || 0;
    const slopingData = (typeof getSlopingBottomData === 'function') ? getSlopingBottomData() : { maxH: 0, weight: 0 };

    let axleRadius = 0;
    if (axle) {
        const axleCoilDiameter = getEffectiveCoilDiameter(axle); axleRadius = axleCoilDiameter / 2;
    } else if (axleData.length > 0) { axleRadius = (getEffectiveCoilDiameter(axleData[0])) / 2; }

    let epSize = 300;
    if (typeof currentFilteredEndplates !== 'undefined' && dom.endplateSelector && dom.endplateSelector.value !== "") {
        const ep = currentFilteredEndplates[dom.endplateSelector.value];
        if (ep && ep.Size) epSize = parseFloat(ep.Size) || 300;
    }
    const epHalf = epSize / 2;

    let guideHeight = floorToAxleCenter - epHalf;
    let verticalToCover = guideHeight - bottomLathHeight;
    if (slopingData && slopingData.maxH > 0) { verticalToCover -= slopingData.maxH; }
    if (verticalToCover < 0) verticalToCover = 0;

    let verticalLaths = lathCompressedHeight > 0 ? Math.ceil(verticalToCover / lathCompressedHeight) : 0;

    let topLaths = 0;
    if (lathCompressedHeight > 0) {
        const horizontalDist = epHalf;
        const verticalDist = epHalf + axleRadius;
        const diagonalLength = Math.sqrt(Math.pow(horizontalDist, 2) + Math.pow(verticalDist, 2));
        const axleCircumference = Math.PI * (axleRadius * 2);
        const wrapLength = axleCircumference * 0.30;
        const strapKey = Object.keys(lath).find(k => k.toLowerCase().trim() === 'attachment strap');
        const attachmentStrapLength = strapKey ? parseFloat(lath[strapKey]) || 0 : 0;
        const distanceToCover = Math.max(0, (diagonalLength + wrapLength) - attachmentStrapLength);
        topLaths = Math.ceil(distanceToCover / lathCompressedHeight);
    }

    let numLaths = verticalLaths + topLaths;
    const lathNameStr = (lath['Name'] || '').toLowerCase();

    dom['lath-count'].textContent = numLaths;
    const numLathsToLift = numLaths >= 3 ? numLaths - 3 : 0;
    dom['laths-to-lift'].textContent = numLathsToLift;
    const compressedCurtainHeight = (numLaths * lathCompressedHeight) + bottomLathHeight + slopingData.maxH;
    const fullCurtainLength = (numLaths * uncompressedLathHeight) + bottomLathHeight + slopingData.maxH;
    dom['curtain-height-extended'].textContent = fullCurtainLength.toFixed(0);
    dom['curtain-height-compressed'].textContent = compressedCurtainHeight.toFixed(0);
    const widthM = (curtainWidth || 0) / 1000;
    let kgsPerM2 = parseFloat(lath['Kgs/ m2']) || 0;
    if (dom.powderCoated && dom.powderCoated.checked) { kgsPerM2 += 0.5; }
    const totalMaterialAreaM2 = widthM * (fullCurtainLength / 1000);
    dom['curtain-area'].textContent = totalMaterialAreaM2.toFixed(2);
    const liftedLathCoverageLength = (numLathsToLift * lathCompressedHeight);
    const liftedCoverageAreaM2 = widthM * (liftedLathCoverageLength / 1000);
    dom['lifted-curtain-area'].textContent = liftedCoverageAreaM2.toFixed(2);
    const lathWeightBasedOnCoverage = widthM * (numLaths * lathCompressedHeight / 1000) * kgsPerM2;
    const bottomLathWeight = widthM * (parseFloat(bottomLath['BLath weight / m length']) || 0);
    let totalEndlockWeight = 0;
    const isWindLath = lathNameStr.includes('wind');
    let endlockOffsets = { cast: 0, wind: 0 };
    if (numLaths > 0 && endlockData.length > 0) {
        const selectedCastEndlockIndex = dom.endlockType.value;
        let castEndlockWeightG = 0;
        if (selectedCastEndlockIndex !== "" && endlockData[selectedCastEndlockIndex]) {
            const selectedEndlock = endlockData[selectedCastEndlockIndex];
            const weightKey = Object.keys(selectedEndlock).find(k => k.toLowerCase().trim() === 'weight in grams');
            castEndlockWeightG = weightKey ? parseFloat(selectedEndlock[weightKey]) : 0;
            const offsetKey = Object.keys(selectedEndlock).find(k => k.toLowerCase().trim() === 'end lock offset');
            endlockOffsets.cast = offsetKey ? parseFloat(selectedEndlock[offsetKey]) : 0;
        }
        if (isWindLath) {
            let windEndlockWeightG = 0;
            const windEndlock = endlockData.find(el => (el['Description'] || '').toLowerCase().includes('75mm wind'));
            if (windEndlock) {
                const weightKey = Object.keys(windEndlock).find(k => k.toLowerCase().trim() === 'weight in grams');
                windEndlockWeightG = weightKey ? parseFloat(windEndlock[weightKey]) : 0;
                const offsetKey = Object.keys(windEndlock).find(k => k.toLowerCase().trim() === 'end lock offset');
                endlockOffsets.wind = offsetKey ? parseFloat(windEndlock[offsetKey]) : 0;
            }
            for (let i = 1; i <= numLaths; i++) {
                if (i % 2 !== 0 && castEndlockWeightG > 0) { totalEndlockWeight += 2 * (castEndlockWeightG / 1000); }
                const isWindLathPosition = (i === 2 || i === 4 || i === 6 || i === 8) || (i > 8 && i % 8 === 0);
                if (isWindLathPosition && windEndlockWeightG > 0) { totalEndlockWeight += 2 * (windEndlockWeightG / 1000); }
            }
        } else {
            if (castEndlockWeightG > 0) {
                const numEndlockPairs = Math.ceil(numLaths / 2); totalEndlockWeight = numEndlockPairs * 2 * (castEndlockWeightG / 1000);
            }
        }
    }
    dom['endlock-weight'].textContent = totalEndlockWeight.toFixed(2);
    const totalWeight = lathWeightBasedOnCoverage + bottomLathWeight + totalEndlockWeight + slopingData.weight;
    dom['weight-kg'].textContent = totalWeight.toFixed(2);

    let torqueWeight;
    const customTorqueWeightValue = parseFloat(dom.customTorqueWeight.value);
    if (dom.useCustomLath && dom.useCustomLath.checked && !isNaN(customTorqueWeightValue) && customTorqueWeightValue > 0) {
        torqueWeight = customTorqueWeightValue;
    } else {
        torqueWeight = totalWeight;
        if (numLaths >= 3) {
            const bufferLathWeight = 3 * (lathCompressedHeight / 1000) * widthM * kgsPerM2;
            let bufferEndlockWeight = 0;
            const selectedCastEndlockIndex = dom.endlockType.value;
            if (selectedCastEndlockIndex !== "" && endlockData[selectedCastEndlockIndex]) {
                const weightKey = Object.keys(endlockData[selectedCastEndlockIndex]).find(k => k.toLowerCase().trim() === 'weight in grams');
                const castEndlockWeightG = weightKey ? parseFloat(endlockData[selectedCastEndlockIndex][weightKey]) : 0;
                if (castEndlockWeightG > 0) { bufferEndlockWeight = 4 * (castEndlockWeightG / 1000); }
            }
            torqueWeight = totalWeight - bufferLathWeight - bufferEndlockWeight;
        }
    }
    dom['torque-weight-kg'].textContent = torqueWeight.toFixed(2);
    const travelHeight = floorToAxleCenter - bottomLathHeight;
    const mainLathVisionKey = Object.keys(lath).find(k => k.toLowerCase().trim() === 'vision percentage');
    const mainLathVisionPercent = mainLathVisionKey ? (parseFloat(lath[mainLathVisionKey]) || 0) : 0;

    if (mainLathVisionPercent > 0) {
        const visionArea = totalMaterialAreaM2 * (mainLathVisionPercent / 100);
        if (dom['vision-area-m2']) dom['vision-area-m2'].textContent = visionArea.toFixed(2);
        if (dom['vision-percentage']) dom['vision-percentage'].textContent = mainLathVisionPercent.toFixed(2);
        if (dom['vision-percentage-para']) dom['vision-percentage-para'].style.display = 'block';
        if (dom['vision-area-m2-para']) dom['vision-area-m2-para'].style.display = 'block';
    } else {
        if (dom['vision-percentage-para']) dom['vision-percentage-para'].style.display = 'none';
        if (dom['vision-area-m2-para']) dom['vision-area-m2-para'].style.display = 'none';
    }
    return { totalWeight, torqueWeight, travelHeight, fullCurtainLength, visionData: null, endlockOffsets };
}

function calculateVisionCurtainProperties(mainLath, bottomLath, axle, curtainWidth, passedFloorToAxleCenter) {
    const visionLath = lathData[dom.visionLathType.value];
    const widthM = (curtainWidth || 0) / 1000;

    const floorToAxleCenter = passedFloorToAxleCenter || parseFloat(dom.height.value) || 0;

    const desiredVisionStart = parseFloat(dom.visionStartHeight.value) || 1000;
    const desiredVisionPanelHeight = parseFloat(dom.visionPanelHeight.value) || 500;

    let endlockOffsets = { cast: 0, wind: 0 };
    const resetAndReturn = () => {
        dom['lath-count'].textContent = '0'; dom['laths-to-lift'].textContent = '0';
        dom['weight-kg'].textContent = '0.00'; dom['torque-weight-kg'].textContent = '0.00';
        dom['curtain-height-extended'].textContent = '0'; dom['curtain-height-compressed'].textContent = '0';
        dom['curtain-area'].textContent = '0.00'; dom['lifted-curtain-area'].textContent = '0.00';
        if (dom['vision-percentage-para']) dom['vision-percentage-para'].style.display = 'none';
        if (dom['vision-area-m2-para']) dom['vision-area-m2-para'].style.display = 'none';
        dom['endlock-weight'].textContent = '0.00';
        return { totalWeight: 0, torqueWeight: 0, travelHeight: 0, fullCurtainLength: 0, visionData: null, endlockOffsets };
    };

    if (!mainLath || !bottomLath || !visionLath || !axle || floorToAxleCenter <= 0 || widthM <= 0) { return resetAndReturn(); }
    const mainLathCompressed = parseFloat(mainLath['Compressed lath height']);
    const mainLathUncompressed = parseFloat(mainLath['uncompressed lath height']) || mainLathCompressed;
    let mainLathKgsM2 = parseFloat(mainLath['Kgs/ m2']);
    if (dom.powderCoated && dom.powderCoated.checked) { mainLathKgsM2 += 0.5; }
    const visionLathCompressed = parseFloat(visionLath['Compressed lath height']);
    const visionLathUncompressed = parseFloat(visionLath['uncompressed lath height']) || visionLathCompressed;
    let visionLathKgsM2 = parseFloat(visionLath['Kgs/ m2']);
    if (dom.powderCoated && dom.powderCoated.checked) { visionLathKgsM2 += 0.5; }

    if (isNaN(mainLathCompressed) || isNaN(visionLathCompressed) || mainLathCompressed <= 0 || visionLathCompressed <= 0) { return resetAndReturn(); }

    const bottomLathHeight = parseFloat(bottomLath['BLath height']) || 0;
    const bottomLathWeightPerM = parseFloat(bottomLath['BLath weight / m length']) || 0;
    const axleRadius = getEffectiveCoilDiameter(axle) / 2;
    const slopingData = (typeof getSlopingBottomData === 'function') ? getSlopingBottomData() : { maxH: 0, weight: 0 };

    let epSize = 300;
    if (typeof currentFilteredEndplates !== 'undefined' && dom.endplateSelector && dom.endplateSelector.value !== "") {
        const ep = currentFilteredEndplates[dom.endplateSelector.value];
        if (ep && ep.Size) epSize = parseFloat(ep.Size) || 300;
    }
    const epHalf = epSize / 2;
    let guideHeight = floorToAxleCenter - epHalf;

    let availableVertical = guideHeight - bottomLathHeight - slopingData.maxH;
    if (availableVertical < 0) availableVertical = 0;

    let actualVisionStart = desiredVisionStart - bottomLathHeight - slopingData.maxH;
    if (actualVisionStart < 0) actualVisionStart = 0;
    if (actualVisionStart > availableVertical) actualVisionStart = availableVertical;

    let numLathsBelow = Math.round(actualVisionStart / mainLathCompressed);

    let remainingForVision = availableVertical - (numLathsBelow * mainLathCompressed);
    if (remainingForVision < 0) remainingForVision = 0;

    let actualVisionPanel = desiredVisionPanelHeight;
    if (actualVisionPanel > remainingForVision) actualVisionPanel = remainingForVision;

    let numLathsVision = 0;
    if (actualVisionPanel > 0) {
        numLathsVision = Math.round(actualVisionPanel / visionLathCompressed);
    }

    const heightCoveredSoFar_compressed = bottomLathHeight + slopingData.maxH + (numLathsBelow * mainLathCompressed) + (numLathsVision * visionLathCompressed);

    let remainingVertical = guideHeight - heightCoveredSoFar_compressed;
    if (remainingVertical < 0) remainingVertical = 0;

    let numVerticalLathsAbove = 0;
    if (mainLathCompressed > 0) {
        numVerticalLathsAbove = Math.ceil(remainingVertical / mainLathCompressed);
    }

    let topLaths = 0;
    if (mainLathCompressed > 0) {
        const horizontalDist = epHalf;
        const verticalDist = epHalf + axleRadius;
        const diagonalLength = Math.sqrt(Math.pow(horizontalDist, 2) + Math.pow(verticalDist, 2));
        const axleCircumference = Math.PI * (axleRadius * 2);
        const wrapLength = axleCircumference * 0.30;
        const strapKey = Object.keys(mainLath).find(k => k.toLowerCase().trim() === 'attachment strap');
        const attachmentStrapLength = strapKey ? parseFloat(mainLath[strapKey]) || 0 : 0;
        const distanceToCover = Math.max(0, (diagonalLength + wrapLength) - attachmentStrapLength);
        topLaths = Math.ceil(distanceToCover / mainLathCompressed);
    }

    let numLathsAbove = numVerticalLathsAbove + topLaths;
    let totalNumLaths = numLathsBelow + numLathsVision + numLathsAbove;

    const lathNameStr = (mainLath['Name'] || '').toLowerCase();

    dom['lath-count'].textContent = totalNumLaths;

    const numLathsToLift = totalNumLaths >= 3 ? totalNumLaths - 3 : 0;
    dom['laths-to-lift'].textContent = numLathsToLift;
    const weightBelow = numLathsBelow * (mainLathCompressed / 1000) * widthM * mainLathKgsM2;
    const weightVision = numLathsVision * (visionLathCompressed / 1000) * widthM * visionLathKgsM2;
    const weightAbove = numLathsAbove * (mainLathCompressed / 1000) * widthM * mainLathKgsM2;
    const bottomLathWeight = widthM * bottomLathWeightPerM;
    let totalEndlockWeight = 0;
    const isWindLath = lathNameStr.includes('wind');

    if (totalNumLaths > 0 && endlockData.length > 0) {
        const selectedCastEndlockIndex = dom.endlockType.value;
        let castEndlockWeightG = 0;
        if (selectedCastEndlockIndex !== "" && endlockData[selectedCastEndlockIndex]) {
            const selectedEndlock = endlockData[selectedCastEndlockIndex];
            const weightKey = Object.keys(selectedEndlock).find(k => k.toLowerCase().trim() === 'weight in grams');
            castEndlockWeightG = weightKey ? parseFloat(selectedEndlock[weightKey]) : 0;
            const offsetKey = Object.keys(selectedEndlock).find(k => k.toLowerCase().trim() === 'end lock offset');
            endlockOffsets.cast = offsetKey ? parseFloat(selectedEndlock[offsetKey]) : 0;
        }
        if (isWindLath) {
            let windEndlockWeightG = 0;
            const windEndlock = endlockData.find(el => (el['Description'] || '').toLowerCase().includes('75mm wind'));
            if (windEndlock) {
                const weightKey = Object.keys(windEndlock).find(k => k.toLowerCase().trim() === 'weight in grams');
                windEndlockWeightG = weightKey ? parseFloat(windEndlock[weightKey]) : 0;
                const offsetKey = Object.keys(windEndlock).find(k => k.toLowerCase().trim() === 'end lock offset');
                endlockOffsets.wind = offsetKey ? parseFloat(windEndlock[offsetKey]) : 0;
            }
            for (let i = 1; i <= totalNumLaths; i++) {
                if (i % 2 !== 0 && castEndlockWeightG > 0) { totalEndlockWeight += 2 * (castEndlockWeightG / 1000); }
                const isWindLathPosition = (i === 2 || i === 4 || i === 6 || i === 8) || (i > 8 && i % 8 === 0);
                if (isWindLathPosition && windEndlockWeightG > 0) { totalEndlockWeight += 2 * (windEndlockWeightG / 1000); }
            }
        } else {
            if (castEndlockWeightG > 0) { const numEndlockPairs = Math.ceil(totalNumLaths / 2); totalEndlockWeight = numEndlockPairs * 2 * (castEndlockWeightG / 1000); }
        }
    }
    if (dom['endlock-weight']) dom['endlock-weight'].textContent = totalEndlockWeight.toFixed(2);
    const totalWeight = weightBelow + weightVision + weightAbove + bottomLathWeight + totalEndlockWeight + slopingData.weight;
    if (dom['weight-kg']) dom['weight-kg'].textContent = totalWeight.toFixed(2);

    let torqueWeight;
    const customTorqueWeightValue = parseFloat(dom.customTorqueWeight.value);
    if (dom.useCustomLath && dom.useCustomLath.checked && !isNaN(customTorqueWeightValue) && customTorqueWeightValue > 0) {
        torqueWeight = customTorqueWeightValue;
    } else {
        torqueWeight = totalWeight;
        if (numLathsAbove >= 3) {
            const bufferLathWeight = 3 * (mainLathCompressed / 1000) * widthM * mainLathKgsM2;
            let bufferEndlockWeight = 0;
            const selectedCastEndlockIndex = dom.endlockType.value;
            if (selectedCastEndlockIndex !== "" && endlockData[selectedCastEndlockIndex]) {
                const weightKey = Object.keys(endlockData[selectedCastEndlockIndex]).find(k => k.toLowerCase().trim() === 'weight in grams');
                const castEndlockWeightG = weightKey ? parseFloat(endlockData[selectedCastEndlockIndex][weightKey]) : 0;
                if (castEndlockWeightG > 0) { bufferEndlockWeight = 4 * (castEndlockWeightG / 1000); }
            }
            torqueWeight = totalWeight - bufferLathWeight - bufferEndlockWeight;
        }
    }
    if (dom['torque-weight-kg']) dom['torque-weight-kg'].textContent = torqueWeight.toFixed(2);
    const compressedCurtainHeight = bottomLathHeight + (numLathsBelow * mainLathCompressed) + (numLathsVision * visionLathCompressed) + (numLathsAbove * mainLathCompressed);
    const fullCurtainLength = bottomLathHeight + (numLathsBelow * mainLathUncompressed) + (numLathsVision * visionLathUncompressed) + (numLathsAbove * mainLathUncompressed);
    const areaBelowMaterial = numLathsBelow * (mainLathUncompressed / 1000) * widthM;
    const areaVisionMaterial = numLathsVision * (visionLathUncompressed / 1000) * widthM;
    const areaAboveMaterial = numLathsAbove * (mainLathUncompressed / 1000) * widthM;
    const totalMaterialArea = areaBelowMaterial + areaVisionMaterial + areaAboveMaterial;
    if (dom['curtain-area']) dom['curtain-area'].textContent = totalMaterialArea.toFixed(2);
    const areaBelowCoverage = numLathsBelow * (mainLathCompressed / 1000) * widthM;
    const areaVisionCoverage = numLathsVision * (visionLathCompressed / 1000) * widthM;
    const numLiftedLathsAbove = Math.max(0, numLathsAbove - 3);
    const liftedAreaAboveCoverage = numLiftedLathsAbove * (mainLathCompressed / 1000) * widthM;
    const liftedCoverageArea = areaBelowCoverage + areaVisionCoverage + liftedAreaAboveCoverage;
    if (dom['lifted-curtain-area']) dom['lifted-curtain-area'].textContent = liftedCoverageArea.toFixed(2);

    if (dom['curtain-height-extended']) dom['curtain-height-extended'].textContent = fullCurtainLength.toFixed(0);
    if (dom['curtain-height-compressed']) dom['curtain-height-compressed'].textContent = compressedCurtainHeight.toFixed(0);

    const travelHeight = floorToAxleCenter - bottomLathHeight;
    const actualVisionStartHeight = bottomLathHeight + (numLathsBelow * mainLathCompressed);
    const actualVisionPanelHeight = numLathsVision * visionLathCompressed;

    const mainLathVisionKey = Object.keys(mainLath).find(k => k.toLowerCase().trim() === 'vision percentage');
    const mainLathVisionPercent = mainLathVisionKey ? (parseFloat(mainLath[mainLathVisionKey]) || 0) : 0;
    const visionLathVisionKey = Object.keys(visionLath).find(k => k.toLowerCase().trim() === 'vision percentage');
    const visionLathVisionPercent = visionLathVisionKey ? (parseFloat(visionLath[visionLathVisionKey]) || 0) : 0;

    const visionAreaFromMain = (areaBelowMaterial + areaAboveMaterial) * (mainLathVisionPercent / 100);
    const visionAreaFromVisionPanel = areaVisionMaterial * (visionLathVisionPercent / 100);
    const totalActualVisionArea = visionAreaFromMain + visionAreaFromVisionPanel;
    const overallVisionPercentage = (totalMaterialArea > 0) ? (totalActualVisionArea / totalMaterialArea) * 100 : 0;

    if (dom['vision-area-m2']) dom['vision-area-m2'].textContent = totalActualVisionArea.toFixed(2);
    if (dom['vision-percentage']) dom['vision-percentage'].textContent = overallVisionPercentage.toFixed(2);
    if (dom['vision-percentage-para']) dom['vision-percentage-para'].style.display = 'block';
    if (dom['vision-area-m2-para']) dom['vision-area-m2-para'].style.display = 'block';

    const visionData = { visionLath, numLathsBelow, numLathsVision, numLathsAbove, actualVisionStartHeight, actualVisionPanelHeight };
    return { totalWeight, torqueWeight, travelHeight, fullCurtainLength, visionData, endlockOffsets };
}

function getSlopingBottomData() {
    const slopeCheck = document.getElementById('isSlopingBottomLath');
    if (!slopeCheck || !slopeCheck.checked) {
        return { weight: 0, maxH: 0, minH: 0, leftH: 0, rightH: 0, foldL: 0, thickness: 0, type: 'C section' };
    }

    const selectedBottomLath = bottomLathData[dom.bottomLathType.value];
    let slopingType = 'C section';
    if (selectedBottomLath) {
        const typeKey = Object.keys(selectedBottomLath).find(k => k.toLowerCase().trim() === 'sloping type');
        if (typeKey && selectedBottomLath[typeKey]) {
            slopingType = selectedBottomLath[typeKey].toString().trim();
        }
    }

    const width = parseFloat(document.getElementById('calculated-curtain-width').textContent) || 0;
    const leftH = parseFloat(document.getElementById('slopeLeftHeight').value) || 0;
    const rightH = parseFloat(document.getElementById('slopeRightHeight').value) || 0;
    const foldL = parseFloat(document.getElementById('slopeFoldLength').value) || 0;
    const thickness = parseFloat(document.getElementById('slopeThickness').value) || 0;
    const density = parseFloat(document.getElementById('slopeMaterial').value) || 7850;

    const faceArea = width * (leftH + rightH) / 2;
    let totalAreaM2 = 0;

    if (slopingType === 'L section') {
        totalAreaM2 = (faceArea + (width * foldL)) / 1000000;
    } else if (slopingType === '2 plates') {
        totalAreaM2 = (faceArea * 2) / 1000000;
    } else {
        totalAreaM2 = (faceArea + (width * foldL * 2)) / 1000000;
    }

    const weight = totalAreaM2 * (thickness / 1000) * density;
    const maxH = Math.max(leftH, rightH);
    const minH = Math.min(leftH, rightH);

    return { weight, maxH, minH, leftH, rightH, foldL, thickness, type: slopingType };
}

function updateChainCalculations() {
    const maxTorqueBarrel = parseFloat(dom['max-torque'].textContent) || 0;
    const plateWheelDia = parseFloat(dom.plateWheelDiameter.value) || 0;
    const motorTeeth = parseInt(dom.motorTeeth.value) || 0;
    const barrelTeeth = parseInt(dom.barrelTeeth.value) || 0;
    const chainPitch = parseFloat(dom.chainPitch.value) || 12.7;

    if (maxTorqueBarrel <= 0 || plateWheelDia <= 0 || motorTeeth <= 0 || barrelTeeth <= 0) {
        ['chain-ratio', 'chain-torque-barrel', 'chain-torque-motor', 'chain-tension-n', 'chain-tension', 'chain-breaking-load-n', 'chain-safety-factor'].forEach(id => {
            if (dom[id]) dom[id].textContent = id.includes('ratio') ? '1 : 1.0' : (id.includes('factor') ? 'N/A' : '0.0');
        });
        if (dom['chain-safety-factor']) dom['chain-safety-factor'].className = "";
        drawChainGraphic(0, 0, 0, 0, 0, 0, 0);
        return;
    }

    const ratio = barrelTeeth / motorTeeth;
    const motorTorque = maxTorqueBarrel / ratio;

    dom['chain-ratio'].textContent = `1 : ${ratio.toFixed(2)}`;
    dom['chain-torque-barrel'].textContent = maxTorqueBarrel.toFixed(1);
    dom['chain-torque-motor'].textContent = motorTorque.toFixed(1);

    const radiusM = (plateWheelDia / 2) / 1000;
    const tensionN = maxTorqueBarrel / radiusM;
    const tensionKg = tensionN / 9.81;

    dom['chain-tension-n'].textContent = tensionN.toFixed(1);
    dom['chain-tension'].textContent = tensionKg.toFixed(1);

    let breakingStrainN = 0;
    if (dom.chainSizeDisplay.dataset.breakingStrain) {
        breakingStrainN = parseFloat(dom.chainSizeDisplay.dataset.breakingStrain);
    }

    dom['chain-breaking-load-n'].textContent = breakingStrainN > 0 ? breakingStrainN.toFixed(0) : '0';

    const safetyFactorEl = dom['chain-safety-factor'];
    if (breakingStrainN > 0 && tensionN > 0) {
        const safetyFactor = breakingStrainN / tensionN;
        safetyFactorEl.textContent = safetyFactor.toFixed(2);

        if (safetyFactor < 6.0) {
            safetyFactorEl.className = "warning-text";
            safetyFactorEl.textContent += " (FAIL < 6:1)";
        } else {
            safetyFactorEl.className = "option-pass";
            safetyFactorEl.textContent += " (PASS)";
        }
    } else {
        safetyFactorEl.textContent = 'N/A';
        safetyFactorEl.className = "";
    }

    const motorDriveshaft = parseFloat(dom['motor-driveshaft-dia'].textContent) || 0;
    const sprocketDia = parseFloat(dom.sprocketDiameter.value) || 0;
    let axleDia = 0;
    const selectedAxleIndex = dom.axleType.value;
    if (selectedAxleIndex !== "" && axleData[selectedAxleIndex]) {
        axleDia = parseFloat(axleData[selectedAxleIndex].Diameter) || 0;
    }

    drawChainGraphic(motorTeeth, barrelTeeth, chainPitch, sprocketDia, plateWheelDia, motorDriveshaft, axleDia);
}

function findAndSetBestAxle(totalWeightKgs, curtainWidth, drawGraphics = true) {
    const width = curtainWidth || 0;
    const additionalLength = parseFloat(dom.additionalLength.value) || 0;
    const totalLength = width + additionalLength;

    if (drawGraphics) dom['total-axle-length'].textContent = totalLength.toFixed(0);

    const selectedShape = document.querySelector('input[name="axleShape"]:checked')?.value || 'circular';

    if (totalLength <= 0 || axleData.length === 0) {
        if (drawGraphics) {
            ['axle-deflection', 'deflection-ratio', 'axle-weight', 'moment-of-inertia', 'total-deflection-weight', 'axle-safety-factor'].forEach(id => dom[id].textContent = '0.00');
            dom['axle-material-grade'].textContent = 'N/A';
            dom.axleType.innerHTML = '<option>-- No data --</option>';
            drawAxleCrossSection(null);
        }
        return { bestAxle: null, deflection: 0, totalLength: 0 };
    }

    const axlesForShape = axleData.map((axle, index) => ({ ...axle, originalIndex: index })).filter(axle => {
        const axleShapeInSheet = (axle.Shape || 'circular').toLowerCase().trim();
        return axleShapeInSheet === selectedShape;
    });

    if (axlesForShape.length === 0) {
        if (drawGraphics) {
            dom.axleType.innerHTML = `<option>-- No suitable ${selectedShape} axles available --</option>`;
            drawAxleCrossSection(null);
        }
        return { bestAxle: null, deflection: 0, totalLength: 0 };
    }

    let requiredRatio = 400;
    if (curtainWidth > 10000) requiredRatio = 800;
    else if (curtainWidth > 8000) requiredRatio = 600;

    let recommendedAxleOriginalIndex = -1;
    const axlePerformances = [];

    axlesForShape.forEach(currentAxle => {
        const perf = performDeflectionCalc(totalWeightKgs, currentAxle, totalLength, curtainWidth);
        axlePerformances.push({ ...perf, originalIndex: currentAxle.originalIndex });

        const passesTest = perf.ratio >= requiredRatio && perf.deflection <= 17;
        if (passesTest && recommendedAxleOriginalIndex === -1) {
            recommendedAxleOriginalIndex = currentAxle.originalIndex;
        }
    });

    if (recommendedAxleOriginalIndex === -1) recommendedAxleOriginalIndex = axlesForShape[0].originalIndex;

    let finalSelectedOriginalIndex;

    if (userSelectedAxleIndex !== null) {
        const stillExists = axlesForShape.some(a => a.originalIndex == userSelectedAxleIndex);
        finalSelectedOriginalIndex = stillExists ? userSelectedAxleIndex : recommendedAxleOriginalIndex;
    } else {
        finalSelectedOriginalIndex = recommendedAxleOriginalIndex;
    }

    if (drawGraphics) {
        const select = dom.axleType;
        select.innerHTML = '';
        axlesForShape.forEach((axle, index) => {
            const perf = axlePerformances[index];
            const option = document.createElement('option');
            option.value = axle.originalIndex;

            let optionText = axle['Name'];
            if (axle['Alternate name']) optionText += ` (${axle['Alternate name']})`;
            option.textContent = optionText;

            const passesTest = perf.ratio >= requiredRatio && perf.deflection <= 17;
            option.classList.toggle('option-pass', passesTest);
            option.classList.toggle('option-fail', !passesTest);
            select.appendChild(option);
        });

        select.value = finalSelectedOriginalIndex;
        select.disabled = false;
    }

    const selectedAxleData = axleData[finalSelectedOriginalIndex];
    const finalPerformance = performDeflectionCalc(totalWeightKgs, selectedAxleData, totalLength, curtainWidth);

    if (drawGraphics) {
        dom['axle-weight'].textContent = finalPerformance.axleWeight.toFixed(2);
        const totalDeflectionWeight = totalWeightKgs + finalPerformance.axleWeight;
        dom['total-deflection-weight'].textContent = totalDeflectionWeight.toFixed(2);
        dom['axle-material-grade'].textContent = finalPerformance.materialGradeValue ? `${finalPerformance.materialGradeValue} MPa` : 'N/A';
        dom['moment-of-inertia'].textContent = finalPerformance.inertiaI.toLocaleString(undefined, { maximumFractionDigits: 2 });
        dom['axle-deflection'].textContent = finalPerformance.deflection.toFixed(2);
        dom['deflection-ratio'].textContent = (finalPerformance.ratio !== Infinity) ? `1 : ${Math.round(finalPerformance.ratio)} (Req. 1:${requiredRatio})` : 'N/A';
        dom['axle-safety-factor'].textContent = isFinite(finalPerformance.safetyFactor) ? finalPerformance.safetyFactor.toFixed(2) : 'Very High';

        if (finalPerformance.ratio < requiredRatio || finalPerformance.deflection > 17) {
            dom['ratio-paragraph'].classList.add('warning-text');
            dom['axle-safety-factor'].parentElement.classList.add('warning-text');
            dom['recommendation-box'].style.display = 'block';

            const autoPass = axlesForShape.find(axle => {
                const p = performDeflectionCalc(totalWeightKgs, axle, totalLength, curtainWidth);
                return p.ratio >= requiredRatio && p.deflection <= 17;
            });

            dom['recommendation-box'].innerHTML = autoPass
                ? `⚠️ <strong>Note:</strong> Your selected axle is below the recommended limit. Consider using <strong>${autoPass['Name']}</strong>.`
                : `⚠️ <strong>Critical:</strong> No available ${selectedShape} axle meets the 17mm deflection limit for this width.`;
        } else {
            dom['ratio-paragraph'].classList.remove('warning-text');
            dom['axle-safety-factor'].parentElement.classList.remove('warning-text');
            dom['recommendation-box'].style.display = 'none';
        }

        const collarSize = getActiveCollarSize();
        drawAxleCrossSection(selectedAxleData, collarSize);
    }

    return { bestAxle: selectedAxleData, deflection: finalPerformance.deflection, totalLength };
}

function performDeflectionCalc(totalWeightKgs, axle, totalLength, curtainWidth) {
    if (!axle) return { deflection: 0, ratio: Infinity, safetyFactor: Infinity, axleWeight: 0, materialGradeValue: 'N/A', inertiaI: 0 };

    const outerDia = parseFloat(axle['Diameter']);
    const wallThick = parseFloat(axle['Wall Thickness']);
    const shape = (axle['Shape'] || 'circular').toLowerCase();
    const lengthM = totalLength / 1000;
    const density = parseFloat(axle['Density (kg/m3)']) || 0;
    const materialGradeValue = axle['Material grade'];
    const youngsModulusE = parseFloat(materialGradeValue) || 199000;

    let inertiaI = 0, axleWeight = 0;

    if (shape === 'octagonal') {
        const Do = outerDia; const Di = Do - 2 * wallThick;
        const seamFactor = 0.92;
        inertiaI = ((4 * Math.sqrt(2) - 5) / 12) * (Math.pow(Do, 4) - Math.pow(Di, 4)) * seamFactor;

        const outerArea = 2 * (Math.sqrt(2) - 1) * Math.pow(Do, 2);
        const innerArea = 2 * (Math.sqrt(2) - 1) * Math.pow(Di, 2);
        const hollowArea_mm2 = outerArea - innerArea;
        const volume_m3 = (hollowArea_mm2 / 1000000) * lengthM;
        axleWeight = volume_m3 * density;
    } else {
        inertiaI = (Math.PI / 64) * (Math.pow(outerDia, 4) - Math.pow(outerDia - 2 * wallThick, 4));
        const outerRadiusM = outerDia / 2 / 1000;
        const innerRadiusM = (outerDia - 2 * wallThick) / 2 / 1000;
        const volumeM3 = Math.PI * (Math.pow(outerRadiusM, 2) - Math.pow(innerRadiusM, 2)) * lengthM;
        axleWeight = volumeM3 * density;
    }

    const totalForceW = (totalWeightKgs + axleWeight) * 9.81;
    const fixityInput = document.getElementById('axleFixity');
    const fixityPercent = fixityInput ? (parseFloat(fixityInput.value) || 0) : 0;
    const safePercent = Math.max(0, Math.min(100, fixityPercent));
    const coefficient = 5 - (4 * (safePercent / 100));

    const deflection = (totalLength > 0 && inertiaI > 0 && youngsModulusE > 0)
        ? (coefficient * totalForceW * Math.pow(totalLength, 3)) / (384 * youngsModulusE * inertiaI)
        : 0;

    const ratio = (deflection > 0) ? totalLength / deflection : Infinity;

    let requiredRatio = 400;
    if (curtainWidth > 10000) requiredRatio = 800;
    else if (curtainWidth > 8000) requiredRatio = 600;

    const safetyFactor = ratio / requiredRatio;
    return { deflection, ratio, safetyFactor, axleWeight, materialGradeValue, inertiaI };
}

function getEffectiveCoilDiameter(axle) {
    if (!axle) return 0;
    const shape = (axle['Shape'] || 'circular').toLowerCase();
    const diameter = parseFloat(axle['Diameter']) || 0;
    if (shape === 'octagonal') { return diameter / Math.cos(Math.PI / 8); }
    return diameter;
}

function calculateEndplateRecommendation() {
    if (endplateData.length === 0) return;

    dom['max-coil-diameter'].textContent = maxCoilDiameter.toFixed(1);
    const axleDeflection = parseFloat(dom['axle-deflection'].textContent) || 0;
    let effectiveCoilDiameter = maxCoilDiameter;

    if (dom.includeDeflectionInSizing.checked && axleDeflection > 0) {
        effectiveCoilDiameter += axleDeflection;
        dom['effective-coil-diameter'].textContent = effectiveCoilDiameter.toFixed(1);
        dom['effective-coil-para'].style.display = 'block';
    } else {
        dom['effective-coil-para'].style.display = 'none';
    }

    const selectedMaterial = dom.matSteel.checked ? 'Steel' : 'Aluminium';

    currentFilteredEndplates = endplateData.filter(plate =>
        plate.Material.toLowerCase() === selectedMaterial.toLowerCase()
    ).sort((a, b) => a.Size - b.Size);

    const select = dom.endplateSelector;
    select.innerHTML = '';

    if (currentFilteredEndplates.length === 0) {
        select.innerHTML = `<option value="">-- No ${selectedMaterial} plates --</option>`;
        updateSelectedEndplateInfo();
        return;
    }

    let autoRecommendedIndex = -1;
    currentFilteredEndplates.forEach((plate, index) => {
        const option = document.createElement('option');
        option.value = index;
        option.textContent = `${plate.Name} (${plate.Size} mm)`;

        if (plate.Size >= effectiveCoilDiameter) {
            option.classList.add('option-pass');
            if (autoRecommendedIndex === -1) { autoRecommendedIndex = index; }
        } else {
            option.classList.add('option-fail');
        }
        select.appendChild(option);
    });

    if (userSelectedEndplateIndex === null || userSelectedEndplateIndex >= currentFilteredEndplates.length) {
        if (autoRecommendedIndex !== -1) {
            select.value = autoRecommendedIndex;
        } else {
            const noPlateOption = document.createElement('option');
            noPlateOption.value = "";
            noPlateOption.textContent = "-- Coil too large for available plates --";
            noPlateOption.selected = true;
            noPlateOption.disabled = true;
            select.prepend(noPlateOption);
        }
    } else {
        select.value = userSelectedEndplateIndex;
    }

    updateSelectedEndplateInfo();
}

function calculateMaxFloorToAxleHeight(endplateSize, lath, bottomLath, axle) {
    if (!lath || !axle || !bottomLath || endplateSize <= 0) return 0;
    const collarSize = getActiveCollarSize();
    const axleCoilDiameter = getEffectiveCoilDiameter(axle);
    const effectiveStartDiameter = Math.max(axleCoilDiameter, collarSize);
    const axleRadius = effectiveStartDiameter / 2;

    const baseLathThickness = parseFloat(lath['Thickness']);
    const lathCompressedHeight = parseFloat(lath['Compressed lath height']);
    const uncompressedLathHeight = parseFloat(lath['uncompressed lath height']) || lathCompressedHeight;
    const bottomLathHeight = parseFloat(bottomLath['BLath height']) || 0;

    if (baseLathThickness <= 0 || effectiveStartDiameter <= 0 || endplateSize <= effectiveStartDiameter || uncompressedLathHeight <= 0) return 0;

    const isReverseCoil = dom.reverseCoil ? (dom.reverseCoil.checked && !dom.reverseCoil.disabled) : false;
    let currentDia = effectiveStartDiameter;
    let maxCurtainLength = 0;
    let halfRevs = 0;

    while (true) {
        let currentLathThickness = baseLathThickness;
        if (isReverseCoil && halfRevs < 4) {
            currentLathThickness += 10;
        }
        if (currentDia + 2 * currentLathThickness > endplateSize) {
            const remainingDia = endplateSize - currentDia;
            if (remainingDia > 0) {
                const partialHalfRevs = remainingDia / currentLathThickness;
                const partialRevsFull = partialHalfRevs / 2;
                maxCurtainLength += (Math.PI * currentDia) * partialRevsFull;
            }
            break;
        }
        const circumference = Math.PI * currentDia;
        maxCurtainLength += circumference / 2;
        currentDia += currentLathThickness;
        halfRevs++;
        if (halfRevs > 500) break;
    }

    const numLaths = (maxCurtainLength - bottomLathHeight) / uncompressedLathHeight;
    const heightToCoverByLaths = numLaths * lathCompressedHeight;
    const maxFloorToAxleHeight = heightToCoverByLaths + bottomLathHeight - axleRadius;
    return maxFloorToAxleHeight > 0 ? maxFloorToAxleHeight : 0;
}

function updateSelectedEndplateInfo() {
    const selectedIndex = parseInt(dom.endplateSelector.value, 10);
    const selectedLath = lathData.length > 0 ? lathData[dom.lathType.value] : null;
    const selectedAxle = axleData.length > 0 ? axleData[dom.axleType.value] : null;
    const selectedBottomLath = bottomLathData.length > 0 ? bottomLathData[dom.bottomLathType.value] : null;
    const numLaths = parseInt(dom['lath-count'].textContent) || 0;

    if (isNaN(selectedIndex) || !currentFilteredEndplates[selectedIndex]) {
        ['endplate-name', 'endplate-size', 'endplate-material'].forEach(id => { dom[id].textContent = 'N/A'; });
        ['prev-endplate-name', 'prev-endplate-height', 'next-endplate-name', 'next-endplate-height'].forEach(id => { dom[id].textContent = 'N/A'; });
        drawEndplateGraphic(null, 0, null, null, 0); calculateEndplateForces(null);
        return;
    }

    const plate = currentFilteredEndplates[selectedIndex];
    dom['endplate-name'].textContent = plate.Name;
    dom['endplate-size'].textContent = plate.Size;
    dom['endplate-material'].textContent = plate.Material;

    drawEndplateGraphic(plate, maxCoilDiameter, selectedAxle, selectedLath, numLaths);
    calculateEndplateForces(plate);

    const prevPlate = selectedIndex > 0 ? currentFilteredEndplates[selectedIndex - 1] : null;
    if (prevPlate && selectedLath && selectedAxle && selectedBottomLath) {
        dom['prev-endplate-name'].textContent = `${prevPlate.Name} (${prevPlate.Size}mm)`;
        const maxHeight = calculateMaxFloorToAxleHeight(prevPlate.Size, selectedLath, selectedBottomLath, selectedAxle);
        dom['prev-endplate-height'].textContent = maxHeight > 0 ? maxHeight.toFixed(0) : 'Too small';
    } else { dom['prev-endplate-name'].textContent = 'N/A'; dom['prev-endplate-height'].textContent = 'N/A'; }

    const nextPlate = selectedIndex < currentFilteredEndplates.length - 1 ? currentFilteredEndplates[selectedIndex + 1] : null;
    if (nextPlate && selectedLath && selectedAxle && selectedBottomLath) {
        dom['next-endplate-name'].textContent = `${nextPlate.Name} (${nextPlate.Size}mm)`;
        const maxHeight = calculateMaxFloorToAxleHeight(nextPlate.Size, selectedLath, selectedBottomLath, selectedAxle);
        dom['next-endplate-height'].textContent = maxHeight > 0 ? maxHeight.toFixed(0) : 'N/A';
    } else { dom['next-endplate-name'].textContent = 'N/A'; dom['next-endplate-height'].textContent = 'N/A'; }
}

function calculateEndplateForces(selectedPlate) {
    if (!selectedPlate) {
        dom['endplate-downward-force'].textContent = '0'; dom['endplate-pullout-force'].textContent = '0';
        drawEndplateForceDiagram(0, 0, 0, 0, 0); return;
    }
    const fixingHolesKey = Object.keys(selectedPlate).find(k => k.toLowerCase().trim() === 'fixing holes');
    const fixingHoleSeparation = fixingHolesKey ? parseFloat(selectedPlate[fixingHolesKey]) : 0;
    const fixingHoleSeparationM = fixingHoleSeparation / 1000;
    const curtainWeightKgs = parseFloat(dom['weight-kg'].textContent) || 0;
    const axleWeightKgs = parseFloat(dom['axle-weight'].textContent) || 0;
    const totalStaticWeightKgs = curtainWeightKgs + axleWeightKgs;
    const totalStaticWeightN = totalStaticWeightKgs * 9.81;
    const offsetDistanceM = (parseFloat(selectedPlate.Size) / 2) / 1000;
    const staticWeightOnPlateN = totalStaticWeightN / 2;
    const totalDownwardForceOnPlate = staticWeightOnPlateN;
    const moment = staticWeightOnPlateN * offsetDistanceM;
    let pulloutForce = 0;
    if (fixingHoleSeparationM > 0) { pulloutForce = moment / fixingHoleSeparationM; }
    const safetyFactor = 1.20;
    const finalDownwardForce = totalDownwardForceOnPlate * safetyFactor;
    const finalPulloutForce = pulloutForce * safetyFactor;
    dom['endplate-downward-force'].textContent = finalDownwardForce.toFixed(0);
    dom['endplate-pullout-force'].textContent = finalPulloutForce.toFixed(0);
    drawEndplateForceDiagram(finalDownwardForce, finalPulloutForce, offsetDistanceM, fixingHoleSeparation, parseFloat(selectedPlate.Size));
}

function calculateSafetyBrakeSelection() {
    const motorMaxTorqueText = dom['max-torque'].textContent;
    const motorMaxTorque = parseFloat(motorMaxTorqueText) || 0;

    if (safetyBrakeData.length === 0 || motorMaxTorque === 0) {
        dom['safety-brake-name'].textContent = 'N/A';
        dom['safety-brake-motor-torque'].textContent = 'N/A';
        dom['safety-brake-capacity'].textContent = 'N/A';
        dom['safety-brake-driveshaft'].textContent = 'N/A';
        dom['safety-brake-max-speed'].textContent = 'N/A';
        dom['actual-barrel-speed'].textContent = 'N/A';
        dom['safety-brake-speed-warning'].style.display = 'none';
        dom.safetyBrakeSelector.innerHTML = '<option value="">-- No Brake --</option>';
        dom.safetyBrakeSelector.value = "";
        return;
    }

    const suitableBrakes = safetyBrakeData.filter(brake => {
        const opTorqueKey = Object.keys(brake).find(k => k.toLowerCase().includes('operating torque'));
        const opTorque = parseFloat(brake[opTorqueKey]) || 0;
        return opTorque >= motorMaxTorque;
    }).sort((a, b) => {
        const opTorqueKey = Object.keys(a).find(k => k.toLowerCase().includes('operating torque'));
        return (parseFloat(a[opTorqueKey]) || 0) - (parseFloat(b[opTorqueKey]) || 0);
    });

    const select = dom.safetyBrakeSelector;
    select.innerHTML = '';

    if (suitableBrakes.length === 0) {
        const option = document.createElement('option');
        option.textContent = "-- No Suitable Safety Brake Found --";
        option.value = "";
        select.appendChild(option);
        select.value = "";

        dom['safety-brake-name'].textContent = 'NO SUITABLE BRAKE FOUND';
        dom['safety-brake-name'].classList.add('warning-text');
        dom['safety-brake-driveshaft'].textContent = 'N/A';
        dom['safety-brake-max-speed'].textContent = 'N/A';
    } else {
        suitableBrakes.forEach((brake) => {
            const option = document.createElement('option');
            const globalIndex = safetyBrakeData.indexOf(brake);
            const opTorqueKey = Object.keys(brake).find(k => k.toLowerCase().includes('operating torque'));
            const opTorque = parseFloat(brake[opTorqueKey]) || 0;
            option.value = globalIndex;
            option.textContent = `${brake.Name} (Op Torque: ${opTorque} Nm)`;
            select.appendChild(option);
        });

        if (select.options.length > 0) {
            select.value = select.options[0].value;
        }

        const selectedBrake = safetyBrakeData[select.value];
        dom['safety-brake-name'].textContent = selectedBrake.Name;
        dom['safety-brake-name'].classList.remove('warning-text');
        dom['safety-brake-motor-torque'].textContent = motorMaxTorque.toFixed(1);

        const opTorqueKey = Object.keys(selectedBrake).find(k => k.toLowerCase().includes('operating torque'));
        dom['safety-brake-capacity'].textContent = parseFloat(selectedBrake[opTorqueKey]) || 0;

        const dsKey = Object.keys(selectedBrake).find(k => k.toLowerCase().includes('driveshaft diameter mm'));
        dom['safety-brake-driveshaft'].textContent = selectedBrake[dsKey] || 'N/A';

        const maxSpeedKey = Object.keys(selectedBrake).find(k => k.toLowerCase().includes('max locking speed'));
        const maxSpeedLimit = maxSpeedKey ? (parseFloat(selectedBrake[maxSpeedKey]) || 0) : 0;
        dom['safety-brake-max-speed'].textContent = maxSpeedLimit > 0 ? `${maxSpeedLimit} RPM` : 'N/A';

        let motorRPM = parseFloat(dom['motor-rpm'].textContent) || 0;
        let barrelRPM = motorRPM;
        const motorSelectorIdx = dom.motorSelector.value;
        if (motorSelectorIdx !== "" && currentFilteredMotors[motorSelectorIdx]) {
            const motor = currentFilteredMotors[motorSelectorIdx];
            if (motor['Mounting type'] === 'Chain drive') {
                const mTeeth = parseInt(dom.motorTeeth.value) || 0;
                const bTeeth = parseInt(dom.barrelTeeth.value) || 0;
                if (mTeeth > 0 && bTeeth > 0) {
                    barrelRPM = motorRPM * (mTeeth / bTeeth);
                }
            }
        }
        dom['actual-barrel-speed'].textContent = barrelRPM.toFixed(2) + " RPM";

        if (maxSpeedLimit > 0 && barrelRPM > maxSpeedLimit) {
            dom['safety-brake-speed-warning'].style.display = 'block';
            dom['actual-barrel-speed'].classList.add('warning-text');
        } else {
            dom['safety-brake-speed-warning'].style.display = 'none';
            dom['actual-barrel-speed'].classList.remove('warning-text');
        }

        const brakeName = selectedBrake.Name;
        const imageContainer = dom['safety-brake-image-container'];
        const imageDisplay = dom['safetyBrakeImageDisplay'];
        if (safetyBrakeImageMap.has(brakeName)) {
            imageDisplay.src = safetyBrakeImageMap.get(brakeName);
            imageContainer.style.display = 'block';
        } else {
            imageContainer.style.display = 'none';
        }
    }
}

function calculateMotorRecommendation(totalWeightKgs, lath, axle, travelHeight, curtainWidth) {
    if (!lath || !axle || !travelHeight || travelHeight <= 0 || totalWeightKgs <= 0) {
        ['max-torque', 'total-revolutions', 'max-torque-inputs'].forEach(id => { dom[id].textContent = '0.0'; });
        lastTorqueProfile = []; maxCoilDiameter = 0; drawTorqueGraph(lastTorqueProfile, dom['torque-graph-container']);
        dom.motorSelector.innerHTML = '<option>-- First select a mounting type --</option>';
        dom.motorSelector.disabled = true; updateSelectedMotorInfo(); return;
    }

    const isReverseCoil = dom.reverseCoil ? (dom.reverseCoil.checked && !dom.reverseCoil.disabled) : false;
    const collarSize = getActiveCollarSize();
    const axleCoilDiameter = getEffectiveCoilDiameter(axle);
    const effectiveStartDiameter = Math.max(axleCoilDiameter, collarSize);

    const { profileData, finalCoilDiameter, totalRevolutions } = getTorqueProfile(totalWeightKgs, lath, travelHeight, effectiveStartDiameter, curtainWidth, isReverseCoil);

    calculatedRotations = totalRevolutions;
    dom['total-revolutions'].textContent = calculatedRotations.toFixed(1);
    maxCoilDiameter = finalCoilDiameter;

    let baselineFriction = parseFloat(dom.friction.value) || 0;
    let additionalFriction = 0;
    if (parseFloat(dom.height.value) >= 7000) additionalFriction += 5;

    let isHighPerformance = false;
    const usageFilterValue = dom.motorUsageFilter.value.toLowerCase();
    if (usageFilterValue.includes('high') || usageFilterValue.includes('hi ') || usageFilterValue.includes('speed')) {
        isHighPerformance = true;
    }
    if (isHighPerformance) additionalFriction += 5;

    const totalAppliedFriction = baselineFriction + additionalFriction;
    dom['total-applied-friction'].textContent = totalAppliedFriction;
    const frictionMultiplier = 1 + (totalAppliedFriction / 100);

    lastTorqueProfile = profileData.map(item => ({ ...item, torque: item.torque * frictionMultiplier }));
    drawTorqueGraph(lastTorqueProfile, dom['torque-graph-container']);

    const requiredTorque = lastTorqueProfile.length > 0 ? Math.max(...lastTorqueProfile.map(p => p.torque)) : 0;
    dom['max-torque'].textContent = requiredTorque.toFixed(1);
    dom['max-torque-inputs'].textContent = requiredTorque.toFixed(1);

    const selectedMountType = dom.motorMountingType.value;
    const selectedVoltage = dom.motorVoltageFilter.value;
    const selectedManufacturer = dom.motorManufacturerFilter.value;
    const selectedUsage = dom.motorUsageFilter.value;
    const selectedMO = dom.motorManualOverrideFilter.value;

    let voltageKey = '', manufacturerKey = '', usageKey = '', moKey = '';
    if (motorData.length > 0) {
        voltageKey = Object.keys(motorData[0]).find(k => k.toLowerCase().trim() === 'voltage');
        manufacturerKey = Object.keys(motorData[0]).find(k => k.toLowerCase().trim() === 'manufacturer');
        usageKey = Object.keys(motorData[0]).find(k => k.toLowerCase().trim() === 'usage type');
        moKey = Object.keys(motorData[0]).find(k => k.toLowerCase().trim() === 'manual override');
    }
    currentFilteredMotors = motorData.filter(motor => {
        const mountMatch = !selectedMountType || motor['Mounting type'] === selectedMountType;
        const motorVoltages = String(motor[voltageKey] || '').split('/').map(v => v.trim());
        const voltageMatch = !selectedVoltage || !voltageKey || motorVoltages.includes(selectedVoltage);
        const manufacturerMatch = !selectedManufacturer || !manufacturerKey || motor[manufacturerKey] === selectedManufacturer;
        const usageMatch = !selectedUsage || !usageKey || motor[usageKey] === selectedUsage;
        const moMatch = !selectedMO || !moKey || String(motor[moKey]).trim().toLowerCase() === String(selectedMO).trim().toLowerCase();
        return mountMatch && voltageMatch && manufacturerMatch && usageMatch && moMatch;
    });

    const select = dom.motorSelector;
    const previousValue = select.value;

    select.innerHTML = ''; select.disabled = false;
    if (currentFilteredMotors.length === 0) {
        select.innerHTML = '<option value="">-- No motors for this type --</option>';
        updateSelectedMotorInfo(); return;
    }

    let recommendedMotorIndexInFilteredList = -1;
    currentFilteredMotors.forEach((motor, index) => {
        const option = document.createElement('option');
        option.value = index;
        const motorTorqueMin = parseFloat(motor['Torque (Nm) min']) || 0;
        const motorTorqueMax = parseFloat(motor['Torque (Nm) max']) || 0;

        option.textContent = `${motor['Name']} (${motorTorqueMin.toFixed(1)}-${motorTorqueMax.toFixed(1)} Nm)`;

        const passesTest = requiredTorque >= motorTorqueMin && requiredTorque <= motorTorqueMax;
        if (passesTest) {
            option.classList.add('option-pass');
            if (recommendedMotorIndexInFilteredList === -1) { recommendedMotorIndexInFilteredList = index; }
        } else {
            option.classList.add('option-fail');
        }
        select.appendChild(option);
    });

    if (previousValue !== "" && currentFilteredMotors[previousValue]) {
        select.value = previousValue;
    } else if (recommendedMotorIndexInFilteredList !== -1) {
        select.value = recommendedMotorIndexInFilteredList;
    } else {
        const noMotorOption = document.createElement('option');
        noMotorOption.value = ""; noMotorOption.textContent = "-- No suitable motor found --";
        noMotorOption.selected = true; noMotorOption.disabled = true;
        select.prepend(noMotorOption);
    }
    updateSelectedMotorInfo();
}

function updateSelectedSafetyBrakeInfo() {
    calculateSafetyBrakeSelection();
    updateSelectedMotorInfo();
    const axleIdx = dom.axleType.value;
    if (axleIdx !== "" && axleData[axleIdx]) {
        const collarSize = getActiveCollarSize();
        drawAxleCrossSection(axleData[axleIdx], collarSize);
    }
}

function updateSelectedMotorInfo() {
    const selectedMotorIndex = dom.motorSelector.value;
    const safetyBrakeTabBtn = document.querySelector('.tab-button[data-tab="safety-brake-content"]');

    const resetChainInfo = () => {
        dom.motorTeeth.value = "";
        dom.barrelTeeth.value = "";
        dom.sprocketDiameter.value = "";
        dom.plateWheelDiameter.value = "";
        dom.chainSizeDisplay.value = "";
        dom.chainSizeDisplay.dataset.breakingStrain = 0;
    };

    if (selectedMotorIndex === "" || !currentFilteredMotors[selectedMotorIndex]) {
        ['motor-name', 'motor-torque', 'motor-rpm', 'motor-driveshaft-dia', 'motor-cycles-per-hour', 'opening-time', 'power-consumed', 'motor-name-inputs', 'motor-torque-inputs'].forEach(id => { dom[id].textContent = 'N/A'; });
        dom['motor-torque-line'].classList.remove('warning-text'); dom['motor-torque-line-inputs'].classList.remove('warning-text');
        dom['motor-image-container'].style.display = 'none';
        dom['motor-limit-turns'].textContent = 'N/A';
        dom['motor-limit-warning'].style.display = 'none';
        resetChainInfo();
        updateChainCalculations();
        return;
    }

    const selectedMotor = currentFilteredMotors[selectedMotorIndex];

    const brakeKey = Object.keys(selectedMotor).find(k => k.toLowerCase().includes('requires additional saftey brake'));
    const needsBrakeValue = brakeKey ? String(selectedMotor[brakeKey]).toLowerCase().trim() : "yes";

    if (needsBrakeValue === "no") {
        if (safetyBrakeTabBtn) safetyBrakeTabBtn.style.display = 'none';
        if (document.getElementById('safety-brake-content').classList.contains('active')) {
            switchTab('motor-content');
        }
    } else {
        if (safetyBrakeTabBtn) safetyBrakeTabBtn.style.display = 'block';
    }

    const motorTorqueMin = parseFloat(selectedMotor['Torque (Nm) min']) || 0;
    const motorTorqueMax = parseFloat(selectedMotor['Torque (Nm) max']) || 0;
    const motorRPM = parseFloat(selectedMotor['RPM']) || 0;
    const motorWattage = parseFloat(selectedMotor['Wattage']);
    const dsKey = Object.keys(selectedMotor).find(k => k.toLowerCase().trim() === 'driveshaft diameter mm');
    const cyclesKey = Object.keys(selectedMotor).find(k => k.toLowerCase().trim() === 'cycles per hour');

    dom['motor-name'].textContent = selectedMotor['Name'];
    dom['motor-torque'].textContent = `${motorTorqueMin.toFixed(1)} - ${motorTorqueMax.toFixed(1)}`;
    dom['motor-rpm'].textContent = motorRPM.toFixed(1);

    let displayShaft = dsKey ? selectedMotor[dsKey] : 'N/A';
    if (!isNaN(parseFloat(displayShaft)) && isFinite(displayShaft)) {
        displayShaft = parseFloat(displayShaft).toFixed(1);
    }

    const selectedBrakeIndex = dom.safetyBrakeSelector.value;
    if (selectedBrakeIndex !== "") {
        const dsVal = parseFloat(dom['safety-brake-driveshaft'].textContent);
        if (!isNaN(dsVal)) {
            const motorOptions = String(displayShaft).split('/').map(s => s.trim());
            if (motorOptions.includes(String(dsVal.toFixed(1))) || motorOptions.includes(String(dsVal))) {
                displayShaft = `${dsVal.toFixed(1)} mm (Matched to Brake)`;
            }
        }
    }
    dom['motor-driveshaft-dia'].textContent = displayShaft;
    dom['motor-name-inputs'].textContent = selectedMotor['Name'];
    dom['motor-torque-inputs'].textContent = `${motorTorqueMin.toFixed(1)} - ${motorTorqueMax.toFixed(1)}`;

    const motorName = selectedMotor['Name'];
    if (motorImageMap.has(motorName)) {
        dom['motorImageDisplay'].src = motorImageMap.get(motorName);
        dom['motor-image-container'].style.display = 'block';
    } else {
        dom['motor-image-container'].style.display = 'none';
    }

    let openingTimeSec = 0;
    if (motorRPM > 0 && calculatedRotations > 0) {
        openingTimeSec = (calculatedRotations / motorRPM) * 60;
        const usageType = (selectedMotor['Usage type'] || '').toLowerCase();
        if (usageType.includes('high') || usageType.includes('hi ') || usageType.includes('speed')) {
            openingTimeSec += 2;
        }
        dom['opening-time'].textContent = openingTimeSec.toFixed(1);
    } else { dom['opening-time'].textContent = '0'; }

    if (motorWattage > 0 && openingTimeSec > 0) {
        const cycleTimeSec = openingTimeSec * 2;
        const wattHours = (motorWattage * cycleTimeSec) / 3600;
        dom['power-consumed'].textContent = `${(wattHours / 1000).toFixed(4)} kWh`;
    } else { dom['power-consumed'].textContent = 'N/A'; }

    const requiredTorque = parseFloat(dom['max-torque'].textContent);
    if (requiredTorque < motorTorqueMin || requiredTorque > motorTorqueMax) {
        dom['motor-torque-line'].classList.add('warning-text'); dom['motor-torque-line-inputs'].classList.add('warning-text');
    } else {
        dom['motor-torque-line'].classList.remove('warning-text'); dom['motor-torque-line-inputs'].classList.remove('warning-text');
    }

    const limitTurnKey = Object.keys(selectedMotor).find(k => k.toLowerCase().trim() === 'limit turn');
    const limitTurnVal = limitTurnKey ? parseFloat(selectedMotor[limitTurnKey]) : 0;

    if (limitTurnVal > 0) {
        const percentUsed = (calculatedRotations / limitTurnVal) * 100;
        dom['motor-limit-turns'].textContent = `${limitTurnVal.toFixed(1)} (${percentUsed.toFixed(0)}% used)`;
        if (calculatedRotations > limitTurnVal) {
            dom['motor-limit-warning'].style.display = 'block';
            dom['motor-limit-turns'].classList.add('warning-text');
        } else {
            dom['motor-limit-warning'].style.display = 'none';
            dom['motor-limit-turns'].classList.remove('warning-text');
        }
    } else {
        dom['motor-limit-turns'].textContent = 'N/A';
        dom['motor-limit-warning'].style.display = 'none';
    }

    const standardCPH = cyclesKey ? parseFloat(selectedMotor[cyclesKey]) : 0;
    let finalCPH = standardCPH;
    if (limitTurnVal > 0 && calculatedRotations > 0 && calculatedRotations < (limitTurnVal * 0.5)) {
        finalCPH = standardCPH * 2;
    }
    dom['motor-cycles-per-hour'].textContent = finalCPH > 0 ? finalCPH.toFixed(1) : 'N/A';

    if (selectedMotor['Mounting type'] === 'Chain drive' && chainDriveData.length > 0) {
        let motorNameClean = selectedMotor['Name'].replace(/\s*\(.*?\)\s*/g, '').trim().toLowerCase();
        const chainSpecs = chainDriveData.find(row => (row['Motor Description'] || '').toString().trim().toLowerCase().includes(motorNameClean));
        if (chainSpecs) {
            dom.motorTeeth.value = chainSpecs['Sprocket teeth'] || "";
            dom.barrelTeeth.value = chainSpecs['Plate wheel'] || "";
            dom.sprocketDiameter.value = chainSpecs['Sprocket diameter'] || "";
            dom.plateWheelDiameter.value = chainSpecs['Platewheel Diameter'] || "";
            const chainSizeKey = Object.keys(chainSpecs).find(k => k.toLowerCase().includes('chain size'));
            dom.chainSizeDisplay.value = chainSizeKey ? chainSpecs[chainSizeKey] : "Unknown";
            dom.chainSizeDisplay.dataset.breakingStrain = parseFloat(chainSpecs['Chain Breaking Strain in newtons']) || 0;
        } else { resetChainInfo(); }
    } else { resetChainInfo(); }
    updateChainCalculations();
    updateWeldCalculations();
}

function updateSelectedWicketInfo() {
    const selectedIndex = dom.wicketDoorSelector.value;
    if (selectedIndex !== "" && wicketData[selectedIndex]) {
        const selectedDoor = wicketData[selectedIndex];
        dom['wicket-door-name'].textContent = selectedDoor.Name || 'N/A';
        dom['wicket-door-height'].textContent = selectedDoor.Height || '0';
        dom['wicket-door-width'].textContent = selectedDoor.Width || '0';
    } else {
        dom['wicket-door-name'].textContent = 'N/A'; dom['wicket-door-height'].textContent = '0'; dom['wicket-door-width'].textContent = '0';
    }
    const curtainWidth = parseFloat(dom['calculated-curtain-width'].textContent) || 0;
    updateWicketCalculationsAndGraphic({ cast: 0, wind: 0 }, curtainWidth);
}

function updateWicketCalculationsAndGraphic(endlockOffsets = { cast: 0, wind: 0 }, curtainWidthRaw, floorToAxleCenter) {
    const calculatedWidths = getCalculatedWidths();
    const curtainWidth = calculatedWidths.curtainWidth;
    const selectedWicketIndex = dom.wicketDoorSelector.value;
    const selectedLathIndex = dom.lathType.value;
    const selectedBottomLathIndex = dom.bottomLathType.value;
    const selectedWicket = (wicketData && selectedWicketIndex !== "") ? wicketData[selectedWicketIndex] : null;
    const selectedLath = (lathData && selectedLathIndex !== "") ? lathData[selectedLathIndex] : null;
    const selectedBottomLath = (bottomLathData && selectedBottomLathIndex !== "") ? bottomLathData[selectedBottomLathIndex] : null;
    const selectedAxle = (axleData && dom.axleType.value !== "") ? axleData[dom.axleType.value] : null;
    let lathsAtWicket = 0, wicketLathHeight = 0;
    if (selectedWicket && selectedLath && selectedBottomLath) {
        const wicketHeight = parseFloat(selectedWicket.Height) || 0;
        const bottomLathHeight = parseFloat(selectedBottomLath['BLath height']) || 0;
        const lathCompressedHeight = parseFloat(selectedLath['Compressed lath height']) || 0;
        if (lathCompressedHeight > 0 && wicketHeight > 0) {
            const wicketGap = 10;
            const heightCoveredByWicketZone = wicketHeight + wicketGap;
            const lathsInZone = Math.ceil(heightCoveredByWicketZone / lathCompressedHeight);
            lathsAtWicket = lathsInZone;
            wicketLathHeight = bottomLathHeight + (lathsInZone * lathCompressedHeight);
        }
    }
    dom['laths-at-wicket'].textContent = lathsAtWicket;
    dom['wicket-lath-height'].textContent = wicketLathHeight.toFixed(0);
    const selectedEndplateIndex = dom.endplateSelector.value;
    const selectedEndplate = (selectedEndplateIndex !== "" && currentFilteredEndplates[selectedEndplateIndex]) ? currentFilteredEndplates[selectedEndplateIndex] : null;

    if (!floorToAxleCenter) {
        const inputHeight = parseFloat(dom.height.value) || 0;
        let epSize = 300;
        if (selectedEndplate) epSize = parseFloat(selectedEndplate.Size) || 300;
        let hangdownValue = 50;
        if (selectedBottomLath && selectedBottomLath['Hangdown'] !== undefined) hangdownValue = parseFloat(selectedBottomLath['Hangdown']) || 50;
        const hType = dom.heightType ? dom.heightType.value : 'axleCenter';

        floorToAxleCenter = inputHeight;
        if (hType === 'undersidePlate') floorToAxleCenter = inputHeight + (epSize / 2);
        else if (hType === 'topPlate') floorToAxleCenter = inputHeight - (epSize / 2);
        else if (hType === 'bottomHangdown') floorToAxleCenter = inputHeight + hangdownValue + (epSize / 2);
    }

    drawWicketGraphic(calculatedWidths, parseFloat(dom.additionalLength.value), parseInt(dom['lath-count'].textContent), selectedLath, selectedBottomLath, selectedAxle, selectedEndplate, selectedWicket, wicketLathHeight, endlockOffsets, floorToAxleCenter);
    calculateWicketTorque(curtainWidth);
}

function calculateWicketTorque(curtainWidth) {
    const selectedLath = lathData.length > 0 ? lathData[dom.lathType.value] : null;
    const selectedAxle = axleData.length > 0 ? axleData[dom.axleType.value] : null;
    const selectedWicket = wicketData.length > 0 ? wicketData[dom.wicketDoorSelector.value] : null;
    const totalWeightKgs = parseFloat(dom['torque-weight-kg'].textContent) || 0;
    if (!selectedLath || !selectedAxle || !selectedWicket || totalWeightKgs <= 0) {
        dom['wicket-max-torque'].textContent = '0.0'; drawTorqueGraph([], dom['wicket-torque-graph-container']); return;
    }

    const bottomLathHeight = bottomLathData.length > 0 ? (parseFloat(bottomLathData[dom.bottomLathType.value]['BLath height']) || 0) : 0;
    const inputHeight = parseFloat(dom.height.value) || 0;
    let travelHeight = inputHeight - bottomLathHeight;
    const collarSize = getActiveCollarSize();
    const axleCoilDiameter = getEffectiveCoilDiameter(selectedAxle);
    const effectiveStartDiameter = Math.max(axleCoilDiameter, collarSize);

    const isReverseCoil = dom.reverseCoil ? (dom.reverseCoil.checked && !dom.reverseCoil.disabled) : false;
    const { profileData } = getTorqueProfileWithWicket(totalWeightKgs, selectedLath, travelHeight, selectedWicket, effectiveStartDiameter, curtainWidth, isReverseCoil);

    const frictionText = dom['total-applied-friction'].textContent;
    const frictionMultiplier = 1 + (parseFloat(frictionText) || 0) / 100;
    const adjustedProfile = profileData.map(item => ({ ...item, torque: item.torque * frictionMultiplier }));
    const requiredTorque = adjustedProfile.length > 0 ? Math.max(...adjustedProfile.map(p => p.torque)) : 0;
    dom['wicket-max-torque'].textContent = requiredTorque.toFixed(1);
    drawTorqueGraph(adjustedProfile, dom['wicket-torque-graph-container']);
}

function getTorqueProfileWithWicket(totalWeightKgs, lath, travelHeight, wicket, effectiveStartDiameter, curtainWidth, isReverseCoil) {
    const profileData = [];
    let heightLifted = 0;
    let currentRollDiameter = effectiveStartDiameter;
    const baseLathThickness = parseFloat(lath['Thickness']);

    if (travelHeight <= 0 || totalWeightKgs <= 0) return { profileData: [], finalCoilDiameter: currentRollDiameter, totalRevolutions: 0 };

    const selectedBottomLath = bottomLathData[dom.bottomLathType.value];
    const widthM = (curtainWidth || 0) / 1000;
    const bottomLathHeight = parseFloat(selectedBottomLath['BLath height']) || 0;
    const slopingData = getSlopingBottomData();
    const bottomLathWeight = widthM * (parseFloat(selectedBottomLath['BLath weight / m length']) || 0) + slopingData.weight;
    const lathsWeight = totalWeightKgs - bottomLathWeight;
    const wicketWidthM = (parseFloat(wicket.Width) || 0) / 1000;
    const wicketHeightM = (parseFloat(wicket.Height) || 0) / 1000;
    let lathKgsPerM2 = parseFloat(lath['Kgs/ m2']) || 0;
    if (dom.powderCoated.checked) lathKgsPerM2 += 0.5;
    const wicketWeightReduction = wicketWidthM * wicketHeightM * lathKgsPerM2;
    const wicketStartHeightFromBottomM = (bottomLathHeight / 1000) + (10 / 1000);
    const wicketEndHeightFromBottomM = wicketStartHeightFromBottomM + wicketHeightM;

    let halfRevs = 0;
    let exactRevs = 0;

    while (heightLifted < travelHeight) {
        let currentLathThickness = baseLathThickness;
        if (isReverseCoil && halfRevs < 4) {
            currentLathThickness += 10;
        }

        const percentLifted = heightLifted / travelHeight;
        const remainingLathWeight = lathsWeight * (1 - percentLifted);
        let remainingTotalWeight = remainingLathWeight + bottomLathWeight;
        const curtainHangingHeightM = (travelHeight - heightLifted) / 1000;
        let reduction = 0;
        if (curtainHangingHeightM >= wicketEndHeightFromBottomM) {
            reduction = wicketWeightReduction;
        } else if (curtainHangingHeightM > wicketStartHeightFromBottomM) {
            const hangingPortionHeight = curtainHangingHeightM - wicketStartHeightFromBottomM;
            reduction = wicketWeightReduction * (hangingPortionHeight / wicketHeightM);
        }
        remainingTotalWeight -= reduction;
        remainingTotalWeight = Math.max(0, remainingTotalWeight);

        const force = remainingTotalWeight * 9.81;
        const radiusM = ((currentRollDiameter + currentLathThickness) / 2) / 1000;
        profileData.push({ torque: force * radiusM, diameter: currentRollDiameter, heightLifted: heightLifted });

        const circumference = Math.PI * currentRollDiameter;
        const halfRevHeight = circumference / 2;

        if (heightLifted + halfRevHeight > travelHeight) {
            const remainingHeight = travelHeight - heightLifted;
            exactRevs += remainingHeight / circumference;
            heightLifted = travelHeight;
            currentRollDiameter += currentLathThickness * (remainingHeight / halfRevHeight);
        } else {
            heightLifted += halfRevHeight;
            currentRollDiameter += currentLathThickness;
            exactRevs += 0.5;
        }
        halfRevs++;
        if (halfRevs > 500) break;
    }
    return { profileData, finalCoilDiameter: currentRollDiameter, totalRevolutions: exactRevs };
}

function getTorqueProfile(totalWeightKgs, lath, travelHeight, effectiveStartDiameter, curtainWidth, isReverseCoil) {
    const profileData = [];
    let heightLifted = 0;
    let currentRollDiameter = effectiveStartDiameter;
    const baseLathThickness = parseFloat(lath['Thickness']) || 0;

    if (travelHeight <= 0 || totalWeightKgs <= 0) return { profileData: [], finalCoilDiameter: currentRollDiameter, totalRevolutions: 0 };

    const selectedBottomLath = bottomLathData[dom.bottomLathType.value];
    const widthM = (curtainWidth || 0) / 1000;
    const slopingData = getSlopingBottomData();
    const bottomLathWeight = widthM * (parseFloat(selectedBottomLath['BLath weight / m length']) || 0) + slopingData.weight;
    const lathsWeight = totalWeightKgs - bottomLathWeight;

    let halfRevs = 0;
    let exactRevs = 0;

    while (heightLifted < travelHeight) {
        let currentLathThickness = baseLathThickness;
        if (isReverseCoil && halfRevs < 4) {
            currentLathThickness += 10;
        }

        const percentLifted = heightLifted / travelHeight;
        const remainingLathWeight = lathsWeight * (1 - percentLifted);
        const remainingTotalWeight = remainingLathWeight + bottomLathWeight;
        const force = remainingTotalWeight * 9.81;
        const radiusM = ((currentRollDiameter + currentLathThickness) / 2) / 1000;
        profileData.push({ torque: force * radiusM, diameter: currentRollDiameter, heightLifted: heightLifted });

        const circumference = Math.PI * currentRollDiameter;
        const halfRevHeight = circumference / 2;

        if (heightLifted + halfRevHeight > travelHeight) {
            const remainingHeight = travelHeight - heightLifted;
            exactRevs += remainingHeight / circumference;
            heightLifted = travelHeight;
            currentRollDiameter += currentLathThickness * (remainingHeight / halfRevHeight);
        } else {
            heightLifted += halfRevHeight;
            currentRollDiameter += currentLathThickness;
            exactRevs += 0.5;
        }
        halfRevs++;
        if (halfRevs > 500) break;
    }
    return { profileData, finalCoilDiameter: currentRollDiameter, totalRevolutions: exactRevs };
}

function getSmallestShaftDiameter() {
    let motorShaftRaw = parseFloat(dom['motor-driveshaft-dia'].textContent);
    if (isNaN(motorShaftRaw)) motorShaftRaw = 40;

    let brakeShaftValue = 0;
    const sbIndex = dom.safetyBrakeSelector ? dom.safetyBrakeSelector.value : "";
    if (sbIndex !== "" && typeof safetyBrakeData !== 'undefined' && safetyBrakeData[sbIndex]) {
        const sb = safetyBrakeData[sbIndex];
        const dsKey = Object.keys(sb).find(k => k.toLowerCase().includes('driveshaft diameter'));
        if (dsKey) brakeShaftValue = parseFloat(sb[dsKey]);
    }
    if (!brakeShaftValue || isNaN(brakeShaftValue)) {
        if (dom['safety-brake-driveshaft'] && dom['safety-brake-driveshaft'].textContent !== 'N/A') {
            brakeShaftValue = parseFloat(dom['safety-brake-driveshaft'].textContent);
        }
    }
    if (isNaN(brakeShaftValue) || brakeShaftValue === 0) brakeShaftValue = 40;

    const lookupBearingSize = (minSize) => {
        if (typeof bearingData === 'undefined' || bearingData.length === 0) return minSize;
        const first = bearingData[0];
        const sizeKey = Object.keys(first).find(k => k.toLowerCase().trim() === 'shaft size in mm');
        if (!sizeKey) return minSize;
        const sorted = [...bearingData].sort((a, b) => (parseFloat(a[sizeKey]) || 0) - (parseFloat(b[sizeKey]) || 0));
        const match = sorted.find(b => (parseFloat(b[sizeKey]) || 0) >= minSize);
        return match ? parseFloat(match[sizeKey]) : minSize;
    };

    const mountType = (dom.motorMountingType && dom.motorMountingType.value) ? dom.motorMountingType.value.toLowerCase() : '';
    const isTubular = mountType.includes('tubular');
    const isChainDrive = mountType.includes('chain');

    let leftShaftDia = 40;
    let rightShaftDia = 40;
    let weldedShafts = [];

    if (isTubular) {
        rightShaftDia = brakeShaftValue;
        weldedShafts.push(rightShaftDia);
    } else if (isChainDrive) {
        rightShaftDia = brakeShaftValue;
        const minLeft = (brakeShaftValue < 30) ? 30 : brakeShaftValue;
        leftShaftDia = lookupBearingSize(minLeft);
        weldedShafts.push(leftShaftDia, rightShaftDia);
    } else {
        leftShaftDia = motorShaftRaw;
        const minRight = (motorShaftRaw < 30) ? 30 : motorShaftRaw;
        rightShaftDia = lookupBearingSize(minRight);
        weldedShafts.push(leftShaftDia, rightShaftDia);
    }

    const valid = weldedShafts.filter(n => !isNaN(n) && n > 0 && n < 9999);
    return valid.length > 0 ? Math.min(...valid) : 40;
}

function updateWeldCalculations() {
    const axleIdx = dom.axleType ? dom.axleType.value : "";
    const container = document.getElementById('weld-check-container');

    if (axleIdx === "" || typeof axleData === 'undefined' || !axleData[axleIdx]) {
        if (container) container.style.display = 'none';
        return;
    }
    if (container) container.style.display = 'block';

    const axle = axleData[axleIdx];
    const axleDia = parseFloat(axle['Diameter']) || 0;

    const plateThickness = (axleDia <= 139) ? 5 : 8;
    if (dom['weld-plate-thickness']) dom['weld-plate-thickness'].value = `${plateThickness} mm`;

    const shaftDia = getSmallestShaftDiameter();
    if (dom['weld-shaft-dia']) dom['weld-shaft-dia'].value = `${shaftDia} mm`;

    const appliedTorque = dom['max-torque'] ? (parseFloat(dom['max-torque'].textContent) || 0) : 0;
    if (dom['weld-applied-torque']) dom['weld-applied-torque'].value = `${appliedTorque.toFixed(1)} Nm`;

    const allowableShearStress = 100;
    const weldTorqueCapacityNm = (allowableShearStress * Math.PI * Math.pow(shaftDia, 2) * plateThickness) / (2 * 1000);

    if (dom['weld-capacity-torque']) dom['weld-capacity-torque'].value = `${weldTorqueCapacityNm.toFixed(0)} Nm`;

    const perimeter = Math.PI * shaftDia;
    if (dom['weld-perimeter']) dom['weld-perimeter'].textContent = perimeter.toFixed(1);

    const radiusM = (shaftDia / 2) / 1000;
    const shearForceN = (radiusM > 0) ? appliedTorque / radiusM : 0;
    if (dom['weld-max-force']) dom['weld-max-force'].textContent = shearForceN.toFixed(0);

    const statusEl = dom['weld-status'];
    if (statusEl) {
        if (appliedTorque > weldTorqueCapacityNm) {
            statusEl.textContent = "FAIL (Weld too weak)";
            statusEl.className = "warning-text";
            if (dom['weld-capacity-torque']) {
                dom['weld-capacity-torque'].style.color = "#d93025";
                dom['weld-capacity-torque'].style.fontWeight = "bold";
            }
        } else {
            const safetyMargin = weldTorqueCapacityNm > 0 ? ((weldTorqueCapacityNm - appliedTorque) / weldTorqueCapacityNm) * 100 : 0;
            statusEl.textContent = `PASS (${safetyMargin.toFixed(0)}% safety margin)`;
            statusEl.className = "option-pass";
            statusEl.style.color = "#1e8e3e";
            if (dom['weld-capacity-torque']) {
                dom['weld-capacity-torque'].style.color = "#1e8e3e";
                dom['weld-capacity-torque'].style.fontWeight = "normal";
            }
        }
    }

    drawWeldGraphic(shaftDia, plateThickness, appliedTorque, weldTorqueCapacityNm);
}