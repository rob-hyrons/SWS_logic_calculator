async function processExcelFile(fileData) {
    userSelectedAxleIndex = null;
    try {
        const workbook = XLSX.read(new Uint8Array(fileData), { type: 'array' });
        const required = {
            'Lath': ['Name', 'Kgs/ m2', 'Thickness', 'Compressed lath height', 'uncompressed lath height', 'Friction %', 'Max Width', 'Lath image', 'Moment of inertia iy', 'Allowable Bending Stress (MPa)', 'vision percentage', 'min axle diameter', 'reversible', 'Motor usage type available'],
            'Bottom lath': ['Bottom lath name', 'BLath height'],
            'Axles': ['Name', 'Diameter', 'Wall Thickness', 'Material grade', "Density (kg/m3)", 'Shape'],
            'Motors': ['Name', 'Torque (Nm) min', 'Torque (Nm) max', 'RPM', 'Mounting type', 'Wattage', 'Voltage', 'Manufacturer', 'Usage type', 'Manual override', 'Motor image', 'Limit turn', 'Driveshaft diameter mm'],
            'SafetyB': ['Name', 'Max Safety Torque (Nm)', 'Operating Torque (Nm)', 'Driveshaft diameter mm', 'Stop distance', 'SB image', 'Max Locking Speed (RPM)'],
            'Endplate': ['Name', 'Size', 'Material', 'Fixing holes'],
            'Wicket doors': ['Name', 'Height', 'Width'],
            'Endlock': ['Description', 'Weight in grams', 'end lock offset'],
            'Guides': ['Name', 'Width', 'Penetration'],
            'Chaindrive': ['Motor Description', 'Sprocket teeth', 'Plate wheel', 'Chain size', 'Chain Breaking Strain in newtons', 'Sprocket diameter', 'Platewheel Diameter'],
            'Bearings': ['Shaft size in mm', 'Bearing name', 'load capacity in kgs']
        };

        for (const sheetName in required) {
            if (!workbook.Sheets[sheetName]) {
                if (sheetName === 'Wicket doors' || sheetName === 'Endlock') {
                    if (sheetName === 'Wicket doors') wicketData = [];
                    if (sheetName === 'Endlock') endlockData = [];
                    continue;
                }
                throw new Error(`Required sheet "${sheetName}" not found or is empty in the Excel file.`);
            }
            const objectData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
            switch (sheetName) {
                case 'Lath': lathData = objectData; break;
                case 'Bottom lath': bottomLathData = objectData; break;
                case 'Axles': axleData = objectData; break;
                case 'Motors': motorData = objectData; break;
                case 'SafetyB': safetyBrakeData = objectData; break;
                case 'Endplate': endplateData = objectData; break;
                case 'Wicket doors': wicketData = objectData; break;
                case 'Endlock': endlockData = objectData; break;
                case 'Guides': guideData = objectData; break;
                case 'Chaindrive': chainDriveData = objectData; break;
                case 'Bearings': bearingData = objectData; break;
            }
        }

        lathImageMap.clear();
        safetyBrakeImageMap.clear();
        motorImageMap.clear();
        guideImageMap.clear();
        bottomLathImageMap.clear();

        const exceljsWorkbook = new ExcelJS.Workbook();
        await exceljsWorkbook.xlsx.load(fileData);

        const lathSheet = exceljsWorkbook.getWorksheet('Lath');
        if (lathSheet) await extractImagesFromSheet(exceljsWorkbook, lathSheet, 'name', 'lath image', lathImageMap);

        const safetyBrakeSheet = exceljsWorkbook.getWorksheet('SafetyB');
        if (safetyBrakeSheet) await extractImagesFromSheet(exceljsWorkbook, safetyBrakeSheet, 'name', 'sb image', safetyBrakeImageMap);

        const motorSheet = exceljsWorkbook.getWorksheet('Motors');
        if (motorSheet) await extractImagesFromSheet(exceljsWorkbook, motorSheet, 'name', 'motor image', motorImageMap);

        const guideSheet = exceljsWorkbook.getWorksheet('Guides');
        if (guideSheet) await extractImagesFromSheet(exceljsWorkbook, guideSheet, 'name', 'guide image', guideImageMap);

        const bottomLathSheet = exceljsWorkbook.getWorksheet('Bottom lath');
        if (bottomLathSheet) await extractImagesFromSheet(exceljsWorkbook, bottomLathSheet, 'bottom lath name', 'bl image', bottomLathImageMap);

        populateDropdown(dom.lathType, lathData, 'Name');
        populateDropdown(dom.guideType, guideData, 'Name');

        const visionSelect = dom.visionLathType;
        visionSelect.innerHTML = `<option value="">-- Select a vision lath --</option>`;
        lathData.forEach((item, index) => {
            const visionKey = Object.keys(item).find(k => k.toLowerCase().trim() === 'vision percentage');
            const visionValue = visionKey ? (parseFloat(item[visionKey]) || 0) : 0;
            if (visionValue > 0) {
                const option = document.createElement('option');
                option.value = index;
                const nameKey = Object.keys(item).find(k => k.toLowerCase().trim() === 'name');
                option.textContent = item[nameKey];
                visionSelect.appendChild(option);
            }
        });

        populateDropdown(dom.bottomLathType, bottomLathData, 'Bottom lath name');
        populateDropdown(dom.endlockType, endlockData, 'Description');
        populateMotorMountingTypes();
        populateMotorVoltageFilter();
        populateMotorManufacturerFilter();
        populateMotorUsageFilter();
        populateMotorManualOverrideFilter();

        setTimeout(() => {
            filterMotorUsageByLath(dom.lathType.value);
            updateAllCalculations();
        }, 100);

        populateDropdown(dom.wicketDoorSelector, wicketData, 'Name');

        ['lathType', 'guideType', 'bottomLathType', 'visionLathType', 'motorMountingType', 'motorVoltageFilter', 'motorManufacturerFilter', 'motorUsageFilter', 'motorManualOverrideFilter', 'safetyBrakeSelector', 'axleType', 'endplateSelector', 'wicketDoorSelector', 'endlockType'].forEach(id => {
            if (dom[id]) dom[id].disabled = false;
        });

        updateSelectedWicketInfo();
        dom['import-status'].textContent = 'Successfully loaded data from repository.';
        dom['import-status'].style.color = 'green';
        updateAllCalculations();
        setupReportFilters();

    } catch (error) {
        dom['import-status'].textContent = `Error processing Excel file: ${error.message}`;
        dom['import-status'].style.color = 'red';
        alert(`Error Reading File: ${error.message}`);
        lathData = []; axleData = []; motorData = []; bottomLathData = []; safetyBrakeData = []; endplateData = []; wicketData = []; endlockData = []; guideData = []; chainDriveData = []; bearingData = [];
    }
}

async function extractImagesFromSheet(workbook, sheet, nameColHeader, imageColHeader, imageMap) {
    let nameCol = -1, imageCol = -1;
    const headerRow = sheet.getRow(1);
    headerRow.eachCell((cell, colNumber) => {
        const headerText = cell.value ? cell.value.toString().toLowerCase().trim() : '';
        if (headerText === nameColHeader) nameCol = colNumber;
        if (headerText === imageColHeader) imageCol = colNumber;
    });

    if (nameCol > 0 && imageCol > 0) {
        const images = sheet.getImages();
        images.forEach(image => {
            const imageRowNumber = image.range.tl.row + 1;
            const nameCell = sheet.getCell(imageRowNumber, nameCol);
            if (nameCell && nameCell.value) {
                const name = nameCell.value.toString();
                const imgData = workbook.getImage(image.imageId);
                const base64Image = btoa(new Uint8Array(imgData.buffer).reduce((data, byte) => data + String.fromCharCode(byte), ''));
                const imageSrc = `data:image/${imgData.extension};base64,${base64Image}`;
                imageMap.set(name, imageSrc);
            }
        });
    }
}

function populateDropdown(selectElement, dataArray, nameField) {
    selectElement.innerHTML = `<option value="">-- Select an option --</option>`;
    dataArray.forEach((item, index) => {
        const option = document.createElement('option');
        option.value = index;
        const header = Object.keys(item).find(k => k.toLowerCase().trim() === nameField.toLowerCase().trim());
        option.textContent = item[header];
        selectElement.appendChild(option);
    });
}

function populateMotorMountingTypes() {
    const mountingTypes = [...new Set(motorData.map(motor => motor['Mounting type']))];
    const select = dom.motorMountingType;
    select.innerHTML = '<option value="">-- All Types --</option>';
    mountingTypes.forEach(type => {
        const option = document.createElement('option');
        option.value = type;
        option.textContent = type;
        select.appendChild(option);
    });
}

function populateMotorVoltageFilter() {
    let voltageKey = '';
    if (motorData.length > 0) {
        voltageKey = Object.keys(motorData[0]).find(k => k.toLowerCase().trim() === 'voltage');
    }
    if (!voltageKey) { dom.motorVoltageFilter.parentElement.style.display = 'none'; return; }

    const allVoltages = motorData.map(motor => String(motor[voltageKey] || ''))
        .join('/')
        .split('/')
        .map(v => v.trim())
        .filter(v => v);

    const uniqueVoltageTypes = [...new Set(allVoltages)];
    const select = dom.motorVoltageFilter;
    select.innerHTML = '<option value="">-- All Voltages --</option>';
    uniqueVoltageTypes.sort().forEach(type => {
        const option = document.createElement('option');
        option.value = type;
        option.textContent = type;
        select.appendChild(option);
    });
    dom.motorVoltageFilter.parentElement.style.display = 'block';
}

function populateMotorManufacturerFilter() {
    let manufacturerKey = '';
    if (motorData.length > 0) {
        manufacturerKey = Object.keys(motorData[0]).find(k => k.toLowerCase().trim() === 'manufacturer');
    }
    if (!manufacturerKey) { dom.motorManufacturerFilter.parentElement.style.display = 'none'; return; }
    const manufacturers = [...new Set(motorData.map(motor => motor[manufacturerKey]).filter(m => m))];
    const select = dom.motorManufacturerFilter;
    select.innerHTML = '<option value="">-- All Manufacturers --</option>';
    manufacturers.sort().forEach(type => {
        const option = document.createElement('option');
        option.value = type;
        option.textContent = type;
        select.appendChild(option);
    });
    dom.motorManufacturerFilter.parentElement.style.display = 'block';
}

function populateMotorUsageFilter() {
    let usageKey = '';
    if (motorData.length > 0) {
        usageKey = Object.keys(motorData[0]).find(k => k.toLowerCase().trim() === 'usage type');
    }
    if (!usageKey) { dom.motorUsageFilter.parentElement.style.display = 'none'; return; }
    const usageTypes = [...new Set(motorData.map(motor => motor[usageKey]).filter(m => m))];
    const select = dom.motorUsageFilter;
    select.innerHTML = '<option value="">-- All Usage Types --</option>';
    usageTypes.sort().forEach(type => {
        const option = document.createElement('option');
        option.value = type;
        option.textContent = type;
        select.appendChild(option);
    });
    dom.motorUsageFilter.parentElement.style.display = 'block';
}

function populateMotorManualOverrideFilter() {
    let moKey = '';
    if (motorData.length > 0) {
        moKey = Object.keys(motorData[0]).find(k => k.toLowerCase().trim() === 'manual override');
    }
    if (!moKey) { dom.motorManualOverrideFilter.parentElement.style.display = 'none'; return; }
    const moValues = [...new Set(motorData.map(motor => motor[moKey]).filter(v => v))];
    const select = dom.motorManualOverrideFilter;
    select.innerHTML = '<option value="">-- All --</option>';
    moValues.sort().forEach(val => {
        const option = document.createElement('option');
        option.value = val;
        option.textContent = val;
        select.appendChild(option);
    });
    dom.motorManualOverrideFilter.parentElement.style.display = 'block';
}

function filterLathDropdownByWidth(curtainWidth) {
    if (!dom.lathType || lathData.length === 0) return;

    let currentlySelectedValue = dom.lathType.value;
    let previousSelectedName = "";

    if (currentlySelectedValue !== "" && lathData[currentlySelectedValue]) {
        const nameKey = Object.keys(lathData[currentlySelectedValue]).find(k => k.toLowerCase().trim() === 'name') || 'Name';
        previousSelectedName = lathData[currentlySelectedValue][nameKey];
    }

    dom.lathType.innerHTML = '<option value="">-- Select an option --</option>';

    lathData.forEach((lath, index) => {
        const maxWidthKey = Object.keys(lath).find(k => k.toLowerCase().trim() === 'max width');
        const maxWidth = maxWidthKey ? parseFloat(lath[maxWidthKey]) : 0;

        if (maxWidth === 0 || curtainWidth <= maxWidth) {
            const option = document.createElement('option');
            option.value = index;
            const nameKey = Object.keys(lath).find(k => k.toLowerCase().trim() === 'name') || 'Name';
            option.textContent = lath[nameKey];
            dom.lathType.appendChild(option);
        }
    });

    let matchFound = false;
    for (let i = 0; i < dom.lathType.options.length; i++) {
        if (dom.lathType.options[i].textContent === previousSelectedName) {
            dom.lathType.selectedIndex = i;
            matchFound = true;
            break;
        }
    }

    if (!matchFound && !dom.useCustomLath.checked && dom.lathType.options.length > 1) {
        dom.lathType.selectedIndex = 1;
        const selectedLath = lathData[dom.lathType.value];
        if (selectedLath && selectedLath['Friction %'] !== undefined) {
            dom.friction.value = selectedLath['Friction %'];
        }
    }
}

function filterBottomLathDropdown(selectedLathIndex) {
    if (!dom.bottomLathType || !bottomLathData || bottomLathData.length === 0) return;

    let targetHeader = "";
    if (selectedLathIndex !== "" && lathData[selectedLathIndex]) {
        const lath = lathData[selectedLathIndex];
        const typeKey = Object.keys(lath).find(k => k.toLowerCase().trim() === 'lath type');
        if (typeKey) {
            targetHeader = String(lath[typeKey]).trim();
        }
    }

    let previousSelectedName = "";
    if (dom.bottomLathType.value !== "" && bottomLathData[dom.bottomLathType.value]) {
        const oldNameKey = Object.keys(bottomLathData[dom.bottomLathType.value]).find(k => k.toLowerCase().includes('bottom lath name'));
        previousSelectedName = bottomLathData[dom.bottomLathType.value][oldNameKey];
    }

    dom.bottomLathType.innerHTML = '<option value="">-- Select an option --</option>';

    bottomLathData.forEach((bLath, index) => {
        const nameKey = Object.keys(bLath).find(k => k.toLowerCase().trim() === 'bottom lath name');
        const bLathName = bLath[nameKey];

        if (!bLathName || String(bLathName).trim() === "" || String(bLathName).includes("undefined")) {
            return;
        }

        let isAllowed = false;
        if (targetHeader === "") {
            isAllowed = true;
        } else {
            const bLathColKey = Object.keys(bLath).find(k => k.trim().toLowerCase() === targetHeader.toLowerCase());
            if (bLathColKey) {
                const cellValue = String(bLath[bLathColKey]).toLowerCase().trim();
                if (cellValue === 'yes' || cellValue === 'y') isAllowed = true;
            }
        }

        if (isAllowed) {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = bLathName;
            dom.bottomLathType.appendChild(option);
        }
    });

    if (previousSelectedName) {
        for (let i = 0; i < dom.bottomLathType.options.length; i++) {
            if (dom.bottomLathType.options[i].textContent === previousSelectedName) {
                dom.bottomLathType.selectedIndex = i;
                return;
            }
        }
    }

    if (dom.bottomLathType.options.length > 1) {
        dom.bottomLathType.selectedIndex = 1;
    }
}

function filterMotorUsageByLath(selectedLathIndex) {
    const usageSelect = dom.motorUsageFilter;
    if (!usageSelect || !lathData || lathData.length === 0) return;

    let allowedUsages = [];
    if (selectedLathIndex !== "" && lathData[selectedLathIndex]) {
        const lath = lathData[selectedLathIndex];
        const key = Object.keys(lath).find(k => k.toLowerCase().trim() === 'motor usage type available');
        if (key && lath[key]) {
            allowedUsages = String(lath[key]).split(',').map(s => s.trim().toLowerCase());
        }
    }

    const isRestricted = allowedUsages.length > 0 && !allowedUsages.includes('all');
    let visibleCount = 0;

    Array.from(usageSelect.options).forEach(option => {
        if (option.value === "") {
            option.style.display = 'block';
            return;
        }

        if (isRestricted) {
            const optionValue = option.value.toLowerCase().trim();
            const isMatch = allowedUsages.includes(optionValue);
            option.style.display = isMatch ? 'block' : 'none';
            if (isMatch) visibleCount++;
        } else {
            option.style.display = 'block';
            visibleCount++;
        }
    });

    if (visibleCount === 0 && isRestricted) {
        console.warn("Filter matched zero items, showing all for safety.");
        Array.from(usageSelect.options).forEach(o => o.style.display = 'block');
    }

    const currentVal = usageSelect.value.toLowerCase().trim();
    if (isRestricted && currentVal !== "" && !allowedUsages.includes(currentVal)) {
        usageSelect.value = "";
        updateAllCalculations();
    }
}

function filterGuideDropdown(selectedLathIndex) {
    if (!dom.guideType || !guideData || guideData.length === 0) return;

    let targetHeader = "";
    if (selectedLathIndex !== "" && lathData[selectedLathIndex]) {
        const lath = lathData[selectedLathIndex];
        const typeKey = Object.keys(lath).find(k => k.toLowerCase().trim() === 'lath type');
        if (typeKey) targetHeader = String(lath[typeKey]).trim();
    }

    let previousSelectedName = "";
    if (dom.guideType.value !== "" && guideData[dom.guideType.value]) {
        const oldNameKey = Object.keys(guideData[dom.guideType.value]).find(k => k.toLowerCase().trim() === 'name');
        previousSelectedName = guideData[dom.guideType.value][oldNameKey];
    }

    dom.guideType.innerHTML = '<option value="">-- Select an option --</option>';

    guideData.forEach((guide, index) => {
        const nameKey = Object.keys(guide).find(k => k.toLowerCase().trim() === 'name');
        const guideName = guide[nameKey];

        if (!guideName || String(guideName).trim() === "" || String(guideName).includes("undefined")) return;

        let isAllowed = false;
        if (targetHeader === "") {
            isAllowed = true;
        } else {
            const guideColKey = Object.keys(guide).find(k => k.trim().toLowerCase() === targetHeader.toLowerCase());
            if (guideColKey) {
                const cellValue = String(guide[guideColKey]).toLowerCase().trim();
                if (cellValue === 'yes' || cellValue === 'y') isAllowed = true;
            }
        }

        if (isAllowed) {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = guideName;
            dom.guideType.appendChild(option);
        }
    });

    if (previousSelectedName) {
        for (let i = 0; i < dom.guideType.options.length; i++) {
            if (dom.guideType.options[i].textContent === previousSelectedName) {
                dom.guideType.selectedIndex = i;
                return;
            }
        }
    }
    if (dom.guideType.options.length > 1) dom.guideType.selectedIndex = 1;
}

function filterEndlockDropdown(selectedLathIndex) {
    if (!dom.endlockType || !endlockData || endlockData.length === 0) return;

    let targetHeader = "";
    if (selectedLathIndex !== "" && lathData[selectedLathIndex]) {
        const lath = lathData[selectedLathIndex];
        const typeKey = Object.keys(lath).find(k => k.toLowerCase().trim() === 'lath type');
        if (typeKey) targetHeader = String(lath[typeKey]).trim();
    }

    let previousSelectedName = "";
    if (dom.endlockType.value !== "" && endlockData[dom.endlockType.value]) {
        const oldNameKey = Object.keys(endlockData[dom.endlockType.value]).find(k => k.toLowerCase().trim() === 'description');
        previousSelectedName = endlockData[dom.endlockType.value][oldNameKey];
    }

    dom.endlockType.innerHTML = '<option value="">-- Select an option --</option>';

    endlockData.forEach((endlock, index) => {
        const nameKey = Object.keys(endlock).find(k => k.toLowerCase().trim() === 'description');
        const endlockName = endlock[nameKey];

        if (!endlockName || String(endlockName).trim() === "" || String(endlockName).includes("undefined")) return;

        let isAllowed = false;
        if (targetHeader === "") {
            isAllowed = true;
        } else {
            const endlockColKey = Object.keys(endlock).find(k => k.trim().toLowerCase() === targetHeader.toLowerCase());
            if (endlockColKey) {
                const cellValue = String(endlock[endlockColKey]).toLowerCase().trim();
                if (cellValue === 'yes' || cellValue === 'y') isAllowed = true;
            }
        }

        if (isAllowed) {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = endlockName;
            dom.endlockType.appendChild(option);
        }
    });

    if (previousSelectedName) {
        for (let i = 0; i < dom.endlockType.options.length; i++) {
            if (dom.endlockType.options[i].textContent === previousSelectedName) {
                dom.endlockType.selectedIndex = i;
                return;
            }
        }
    }
    if (dom.endlockType.options.length > 1) dom.endlockType.selectedIndex = 1;
}

function handleCsvImport() {
    const csvFileInput = document.getElementById('csvFileInput');
    const statusDiv = document.getElementById('import-status-admin');

    if (!csvFileInput.files || csvFileInput.files.length === 0) {
        statusDiv.textContent = 'Please select a CSV file first.';
        statusDiv.style.color = 'red';
        return;
    }
    const file = csvFileInput.files[0];
    statusDiv.textContent = 'Importing...';
    statusDiv.style.color = '#555';

    Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: function(results) {
            if (results.errors.length > 0) {
                statusDiv.textContent = `Error parsing CSV: ${results.errors[0].message}`;
                statusDiv.style.color = 'red';
                return;
            }
            if (results.data.length === 0) {
                statusDiv.textContent = 'CSV file is empty or contains only headers.';
                statusDiv.style.color = 'red';
                return;
            }
            populateFieldsFromCsv(results.data[0]);
            statusDiv.textContent = `Successfully imported data for "${results.data[0].Calculation_ID || 'N/A'}".`;
            statusDiv.style.color = 'green';
        },
        error: function(err) {
            statusDiv.textContent = `An error occurred: ${err}`;
            statusDiv.style.color = 'red';
        }
    });
}

function populateFieldsFromCsv(data) {
    const getVal = (key) => (data[key] || '').trim();
    const mappings = {
        'Curtain_Width_mm': { id: 'width', type: 'number' },
        'Curtain_Height_mm': { id: 'height', type: 'number' },
        'Additional_Axle_Width_mm': { id: 'additionalLength', type: 'number' },
        'Collar_Size_mm': { id: 'collarSize', type: 'number' },
        'Friction_Allowance_Percent': { id: 'friction', type: 'number' },
        'Vision_Start_Height_mm': { id: 'visionStartHeight', type: 'number' },
        'Vision_Panel_Height_mm': { id: 'visionPanelHeight', type: 'number' },
        'Is_Powder_Coated': { id: 'powderCoated', type: 'checkbox' },
        'Has_Vision_Slats': { id: 'addVision', type: 'checkbox' },
        'Include_Deflection_In_Sizing': { id: 'includeDeflectionInSizing', type: 'checkbox' },
        'Reverse_Coil': { id: 'reverseCoil', type: 'checkbox' },
        'Lath_Type_Name': { id: 'lathType', type: 'select' },
        'Endlock_Type_Name': { id: 'endlockType', type: 'select' },
        'Bottom_Lath_Name': { id: 'bottomLathType', type: 'select' },
        'Vision_Lath_Name': { id: 'visionLathType', type: 'select' },
        'Motor_Mounting_Type': { id: 'motorMountingType', type: 'select' },
        'Wicket_Door_Name': { id: 'wicketDoorSelector', type: 'select' },
        'Endplate_Material': { name: 'material', type: 'radio' },
    };

    for (const key in mappings) {
        const value = getVal(key);
        if (value === '') continue;
        const config = mappings[key];
        switch (config.type) {
            case 'number':
                const numEl = document.getElementById(config.id);
                if (numEl) numEl.value = value;
                break;
            case 'checkbox':
                const checkEl = document.getElementById(config.id);
                if (checkEl) checkEl.checked = (value.toLowerCase() === 'true');
                break;
            case 'select':
                const selectEl = document.getElementById(config.id);
                if (selectEl) {
                    for (let i = 0; i < selectEl.options.length; i++) {
                        if (selectEl.options[i].text.trim() === value.trim()) {
                            selectEl.value = selectEl.options[i].value;
                            break;
                        }
                    }
                }
                break;
            case 'radio':
                const radioEl = document.querySelector(`input[name="${config.name}"][value="${value}"]`);
                if (radioEl) radioEl.checked = true;
                break;
        }
    }
    if (dom.useCollar && dom.collarSize) {
        const importedCollar = parseFloat(dom.collarSize.value) || 0;
        dom.useCollar.checked = importedCollar > 0;
        dom['collar-size-group'].style.display = dom.useCollar.checked ? 'block' : 'none';
    }
    dom.addVision.dispatchEvent(new Event('change'));
    updateAllCalculations();
    switchTab('inputs-content');
}