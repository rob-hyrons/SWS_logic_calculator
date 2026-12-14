function setupReportFilters() {
    const lathSelect = document.getElementById('reportLathType');
    populateDropdown(lathSelect, lathData, 'Name');

    const lathSelect2 = document.getElementById('reportLathType2');
    lathSelect2.innerHTML = `<option value="">-- None (Use Primary) --</option>`;
    lathData.forEach((item, index) => {
        const option = document.createElement('option');
        option.value = index;
        option.textContent = item.Name;
        lathSelect2.appendChild(option);
    });

    const endlockSelect = document.getElementById('reportEndlockType');
    populateDropdown(endlockSelect, endlockData, 'Description');
    const bottomLathSelect = document.getElementById('reportBottomLathType');
    populateDropdown(bottomLathSelect, bottomLathData, 'Bottom lath name');

    let manufacturerKey = '', voltageKey = '', mountingKey = '', usageKey = '';
    if (motorData.length > 0) {
        const firstMotor = motorData[0];
        manufacturerKey = Object.keys(firstMotor).find(k => k.toLowerCase().trim() === 'manufacturer');
        voltageKey = Object.keys(firstMotor).find(k => k.toLowerCase().trim() === 'voltage');
        mountingKey = Object.keys(firstMotor).find(k => k.toLowerCase().trim() === 'mounting type');
        usageKey = Object.keys(firstMotor).find(k => k.toLowerCase().trim() === 'usage type');
    }

    const setupFilterGroup = (containerId, key, data, className) => {
        const container = document.getElementById(containerId); container.innerHTML = '';
        if (key) {
            const uniqueValues = [...new Set(data.map(item => item[key]).filter(val => val))];
            uniqueValues.sort().forEach(value => {
                const controlItem = document.createElement('div'); controlItem.className = 'admin-control-item';
                controlItem.innerHTML = `<label><input type="checkbox" class="${className}" value="${value}" checked> ${value}</label>`;
                container.appendChild(controlItem);
            });
        } else { container.innerHTML = `<p><em>Column not found in data.</em></p>`; }
    };

    setupFilterGroup('report-motor-filter-container', manufacturerKey, motorData, 'report-motor-checkbox');
    setupFilterGroup('report-motor-voltage-filter-container', voltageKey, motorData, 'report-voltage-checkbox');
    setupFilterGroup('report-motor-mounting-filter-container', mountingKey, motorData, 'report-mounting-checkbox');
    setupFilterGroup('report-motor-usage-filter-container', usageKey, motorData, 'report-usage-checkbox');

    document.getElementById('reportMotorSelectAll').addEventListener('click', () => document.querySelectorAll('.report-motor-checkbox').forEach(cb => cb.checked = true));
    document.getElementById('reportMotorDeselectAll').addEventListener('click', () => document.querySelectorAll('.report-motor-checkbox').forEach(cb => cb.checked = false));
    document.getElementById('reportVoltageSelectAll').addEventListener('click', () => document.querySelectorAll('.report-voltage-checkbox').forEach(cb => cb.checked = true));
    document.getElementById('reportVoltageDeselectAll').addEventListener('click', () => document.querySelectorAll('.report-voltage-checkbox').forEach(cb => cb.checked = false));
    document.getElementById('reportMountingSelectAll').addEventListener('click', () => document.querySelectorAll('.report-mounting-checkbox').forEach(cb => cb.checked = true));
    document.getElementById('reportMountingDeselectAll').addEventListener('click', () => document.querySelectorAll('.report-mounting-checkbox').forEach(cb => cb.checked = false));
    document.getElementById('reportUsageSelectAll').addEventListener('click', () => document.querySelectorAll('.report-usage-checkbox').forEach(cb => cb.checked = true));
    document.getElementById('reportUsageDeselectAll').addEventListener('click', () => document.querySelectorAll('.report-usage-checkbox').forEach(cb => cb.checked = false));

    const genBtn = document.getElementById('generateCsvButton');
    const newBtn = genBtn.cloneNode(true);
    genBtn.parentNode.replaceChild(newBtn, genBtn);
    newBtn.addEventListener('click', generateCsvReport);
}

function calculateCurtainPropertiesHeadless(lath, bottomLath, endlock, width_mm, height_mm, isPowderCoated) {
    if (!lath || !bottomLath || height_mm <= 0) { return { totalWeight: 0, torqueWeight: 0, travelHeight: 0 }; }

    const lathCompressedHeight = parseFloat(lath['Compressed lath height']);
    const bottomLathHeight = parseFloat(bottomLath['BLath height']) || 0;
    const widthM = width_mm / 1000;

    const epSize = 300;
    const guideHeight = height_mm - (epSize / 2);
    let verticalToCover = Math.max(0, guideHeight - bottomLathHeight);
    let numLaths = lathCompressedHeight > 0 ? Math.ceil(verticalToCover / lathCompressedHeight) : 0;

    const castEndlockObj = endlockData.find(el => (el['Description'] || '').toLowerCase().includes('75mm cast'));
    const windEndlockObj = endlockData.find(el => (el['Description'] || '').toLowerCase().includes('75mm wind'));

    const castWeightG = castEndlockObj ? (parseFloat(castEndlockObj['Weight in grams']) || 0) : 0;
    const windWeightG = windEndlockObj ? (parseFloat(windEndlockObj['Weight in grams']) || 0) : 0;

    let totalEndlockWeight = 0;
    const isWindLath = (lath['Name'] || '').toLowerCase().includes('wind');

    if (isWindLath) {
        const castCount = Math.floor(numLaths / 2);
        totalEndlockWeight += castCount * 2 * (castWeightG / 1000);

        let windCount = 0;
        if (numLaths >= 2) windCount += 1;
        if (numLaths >= 4) windCount += 1;
        if (numLaths >= 6) windCount += 1;
        if (numLaths >= 8) windCount += 1;
        if (numLaths > 8) windCount += Math.floor((numLaths - 8) / 8);

        totalEndlockWeight += windCount * 2 * (windWeightG / 1000);
    } else {
        totalEndlockWeight = Math.ceil(numLaths / 2) * 2 * (castWeightG / 1000);
    }

    let kgsPerM2 = parseFloat(lath['Kgs/ m2']) || 0;
    if (isPowderCoated) kgsPerM2 += 0.5;

    const lathWeight = widthM * (numLaths * lathCompressedHeight / 1000) * kgsPerM2;
    const bottomLathWeight = widthM * (parseFloat(bottomLath['BLath weight / m length']) || 0);

    const totalWeight = lathWeight + bottomLathWeight + totalEndlockWeight;

    let torqueWeight = totalWeight;
    if (numLaths >= 3) {
        const bufferWeight = 3 * (lathCompressedHeight / 1000) * widthM * kgsPerM2;
        torqueWeight -= bufferWeight;
    }

    return { totalWeight, torqueWeight, travelHeight: height_mm - bottomLathHeight };
}

function findBestAxleHeadless(totalWeightKgs, totalLength, lath, width_mm) {
    if (totalLength <= 0 || axleData.length === 0) { return { name: 'null', deflection: 0, axleObj: null }; }
    const axlesForShape = axleData.filter(axle => (axle.Shape || 'circular').toLowerCase().trim() === 'circular');
    if (axlesForShape.length === 0) return { name: 'null', deflection: 0, axleObj: null };
    let bestAxle = null;
    let bestDeflection = 0;
    let requiredRatio = 400;
    if (width_mm > 10000) requiredRatio = 800;
    else if (width_mm > 8000) requiredRatio = 600;
    for (const axle of axlesForShape) {
        const perf = performDeflectionCalc(totalWeightKgs, axle, totalLength, width_mm);
        if (perf.ratio >= requiredRatio && perf.deflection <= 17) {
            bestAxle = axle;
            bestDeflection = perf.deflection;
            break;
        }
    }
    if (bestAxle) {
        return { name: bestAxle.Name, deflection: bestDeflection, axleObj: bestAxle };
    } else {
        let bestFailAxle = axlesForShape[0];
        let minDeflection = Infinity;
        axlesForShape.forEach(axle => {
            const perf = performDeflectionCalc(totalWeightKgs, axle, totalLength, width_mm);
            if (perf.deflection < minDeflection) {
                minDeflection = perf.deflection;
                bestFailAxle = axle;
            }
        });
        return { name: bestFailAxle.Name, deflection: minDeflection, axleObj: bestFailAxle };
    }
}

async function generateCsvReport() {
    const statusDiv = document.getElementById('csv-generation-status');
    statusDiv.textContent = 'Analyzing combinations...';
    statusDiv.style.color = 'blue';

    const minW = parseInt(document.getElementById('reportMinWidth').value);
    const maxW = parseInt(document.getElementById('reportMaxWidth').value);
    const minH = parseInt(document.getElementById('reportMinHeight').value);
    const maxH = parseInt(document.getElementById('reportMaxHeight').value);
    const interval = parseInt(document.getElementById('reportInterval').value);

    const primaryLath = lathData[document.getElementById('reportLathType').value];
    const secondaryLathIdx = document.getElementById('reportLathType2').value;
    const secondaryLath = secondaryLathIdx !== "" ? lathData[secondaryLathIdx] : null;
    const switchWidth = parseInt(document.getElementById('reportLathLimit').value) || 99999;
    const bottomLath = bottomLathData[document.getElementById('reportBottomLathType').value];
    const endlock = endlockData[document.getElementById('reportEndlockType').value];
    const isPC = document.getElementById('reportPowderCoated').checked;
    const useReverse = document.getElementById('reportReverseCoil').checked;

    const selectedMounts = Array.from(document.querySelectorAll('.report-mounting-checkbox:checked')).map(cb => cb.value);
    const selectedVolts = Array.from(document.querySelectorAll('.report-voltage-checkbox:checked')).map(cb => cb.value);
    const selectedMfrs = Array.from(document.querySelectorAll('.report-motor-checkbox:checked')).map(cb => cb.value);
    const selectedUsages = Array.from(document.querySelectorAll('.report-usage-checkbox:checked')).map(cb => cb.value);

    const widths = [];
    for (let w = minW; w <= maxW; w += interval) widths.push(w);
    const heights = [];
    for (let h = minH; h <= maxH; h += interval) heights.push(h);

    const fullCsvRows = [];
    const techCache = new Map();

    statusDiv.textContent = 'Generating motor grids...';

    const appendMotorTable = (motorsList, mount, volt, mfr, usage, labelSuffix = '') => {
        if (motorsList.length === 0) return;

        fullCsvRows.push([`MOTOR CHART: ${mfr} | ${mount}${labelSuffix} | ${volt} | USAGE: ${usage}`]);
        fullCsvRows.push(["Height \\ Width", ...widths]);

        heights.forEach(h => {
            const row = [h];
            widths.forEach(w => {
                const cacheKey = `${w}-${h}-${usage}`;
                let sys;
                if (techCache.has(cacheKey)) {
                    sys = techCache.get(cacheKey);
                } else {
                    const activeLath = (w > switchWidth && secondaryLath) ? secondaryLath : primaryLath;
                    const dummyMotor = { "Usage type": usage };
                    sys = calculateSystemHeadless(w, h, activeLath, bottomLath, endlock, isPC, useReverse, dummyMotor);
                    techCache.set(cacheKey, sys);
                }

                const getMaxTorque = (m) => {
                    const val = parseFloat(m['Torque (Nm) max']);
                    return isNaN(val) ? Infinity : val;
                };
                const bestMotor = motorsList
                    .filter(m => sys.torque <= getMaxTorque(m))
                    .sort((a, b) => {
                        const diff = getMaxTorque(a) - getMaxTorque(b);
                        if (diff !== 0) return diff;
                        return (parseFloat(a['Torque (Nm) min']) || 0) - (parseFloat(b['Torque (Nm) min']) || 0);
                    })[0];
                if (bestMotor) {
                    row.push(bestMotor.Name);
                } else {
                    row.push("---");
                }
            });
            fullCsvRows.push(row);
        });
        fullCsvRows.push([]);
        fullCsvRows.push([]);
    };

    for (const mount of selectedMounts) {
        const isTubular = String(mount).toLowerCase().includes('tubular');

        for (const volt of selectedVolts) {
            for (const mfr of selectedMfrs) {
                for (const usage of selectedUsages) {

                    const groupMotors = motorData.filter(m => {
                        const voltKey = Object.keys(m).find(k => k.toLowerCase().trim() === 'voltage');
                        const mfrKey = Object.keys(m).find(k => k.toLowerCase().trim() === 'manufacturer');
                        const usageKey = Object.keys(m).find(k => k.toLowerCase().trim() === 'usage type');
                        const mountKey = Object.keys(m).find(k => k.toLowerCase().trim() === 'mounting type');
                        const motorVoltages = String(m[voltKey] || '').split('/').map(v => v.trim());

                        return (mountKey ? m[mountKey] === mount : m['Mounting type'] === mount) &&
                            m[mfrKey] === mfr &&
                            m[usageKey] === usage &&
                            motorVoltages.includes(volt);
                    });

                    if (groupMotors.length > 0) {
                        if (isTubular) {
                            const getManualOverrideVal = (m) => {
                                const moKey = Object.keys(m).find(k => k.toLowerCase().trim() === 'manual override');
                                return moKey ? String(m[moKey] || '').trim().toLowerCase() : '';
                            };

                            const overrideMotors = groupMotors.filter(m => getManualOverrideVal(m) === 'yes');
                            const nonOverrideMotors = groupMotors.filter(m => getManualOverrideVal(m) !== 'yes');

                            appendMotorTable(overrideMotors, mount, volt, mfr, usage, ' (Manual Override)');
                            appendMotorTable(nonOverrideMotors, mount, volt, mfr, usage, ' (Non-Override)');
                        } else {
                            appendMotorTable(groupMotors, mount, volt, mfr, usage);
                        }
                    }
                }
            }
        }
    }

    const createTechTable = (title, displayFn) => {
        fullCsvRows.push([`REFERENCE: ${title}`]);
        fullCsvRows.push(["Height \\ Width", ...widths]);
        heights.forEach(h => {
            const row = [h];
            widths.forEach(w => {
                const activeLath = (w > switchWidth && secondaryLath) ? secondaryLath : primaryLath;
                const sys = calculateSystemHeadless(w, h, activeLath, bottomLath, endlock, isPC, useReverse, { "Usage type": "Standard" });
                row.push(displayFn(sys));
            });
            fullCsvRows.push(row);
        });
        fullCsvRows.push([]);
        fullCsvRows.push([]);
    };

    createTechTable("REQUIRED TORQUE (Nm)", (s) => s.torque.toFixed(1));
    createTechTable("AXLE SELECTION", (s) => s.axleName);
    createTechTable("TOTAL WEIGHT (kg)", (s) => s.weight.toFixed(1));

    createTechTable("RECOMMENDED SAFETY BRAKE (Based on Required Torque)", (sys) => {
        if (safetyBrakeData.length === 0) return "No Brake Data";
        const suitableBrake = safetyBrakeData.filter(brake => {
            const opTorqueKey = Object.keys(brake).find(k => k.toLowerCase().includes('operating torque'));
            return (parseFloat(brake[opTorqueKey]) || 0) >= sys.torque;
        }).sort((a, b) => {
            const opA = parseFloat(a[Object.keys(a).find(k => k.toLowerCase().includes('operating torque'))]) || 0;
            const opB = parseFloat(b[Object.keys(b).find(k => k.toLowerCase().includes('operating torque'))]) || 0;
            return opA - opB;
        })[0];
        return suitableBrake ? suitableBrake.Name : "OVER CAPACITY";
    });

    downloadCsv(fullCsvRows);
    statusDiv.textContent = 'Complete! CSV Downloaded.';
    statusDiv.style.color = 'green';
}

function calculateSystemHeadless(width, height, lath, bottomLath, endlock, isPC, useReverse, motorObj) {
    const props = calculateCurtainPropertiesHeadless(lath, bottomLath, endlock, width, height, isPC);
    const axleRes = findBestAxleHeadless(props.totalWeight, width + 20, lath, width);
    const axle = axleRes.axleObj;

    const lathThickness = parseFloat(lath['Thickness']) || 0;
    const axleCoilDiameter = getEffectiveCoilDiameter(axle);
    const collarSize = getActiveCollarSize();
    const startDia = Math.max(axleCoilDiameter, collarSize);

    const widthM = width / 1000;
    const bLathWeight = widthM * (parseFloat(bottomLath['BLath weight / m length']) || 0);
    const lathsWeight = props.torqueWeight - bLathWeight;

    let heightLifted = 0;
    let currentRollDiameter = startDia;
    let maxTorqueFound = 0;
    let halfRevs = 0;

    while (heightLifted < props.travelHeight) {
        let t = lathThickness;
        if (useReverse && halfRevs < 4) t += 10;
        const force = ((lathsWeight * (1 - heightLifted / props.travelHeight)) + bLathWeight) * 9.81;
        const radiusM = ((currentRollDiameter + t) / 2) / 1000;
        maxTorqueFound = Math.max(maxTorqueFound, force * radiusM);
        heightLifted += (Math.PI * currentRollDiameter) / 2;
        currentRollDiameter += t;
        halfRevs++;
        if (halfRevs > 500) break;
    }

    const frictionKey = Object.keys(lath).find(k => k.toLowerCase().trim() === 'friction %');
    let totalFriction = frictionKey ? (parseFloat(lath[frictionKey]) || 0) : 10;

    if (height >= 7000) totalFriction += 5;

    if (motorObj) {
        const usageKey = Object.keys(motorObj).find(k => k.toLowerCase().trim() === 'usage type');
        const usage = usageKey ? (String(motorObj[usageKey])).toLowerCase() : '';
        if (usage.includes('high') || usage.includes('hi ') || usage.includes('speed')) {
            totalFriction += 5;
        }
    }

    return {
        torque: maxTorqueFound * (1 + totalFriction / 100),
        weight: props.totalWeight,
        axleName: axleRes.name,
        deflection: axleRes.deflection,
        revs: halfRevs / 2
    };
}

function downloadCsv(data) {
    let csvContent = "";
    data.forEach(function(rowArray) {
        let row = rowArray.map(item =>
            `"${String(item).replace(/\u00A0/g, ' ').replace(/"/g, '""')}"`
        ).join(",");
        csvContent += row + "\r\n";
    });

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "shutter_report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
