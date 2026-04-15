// enhanced-certificates.js - نسخة احترافية من مصمم الشهادات

// ==================== ENHANCED CERTIFICATE DESIGNER ====================

let selectedElement = null;
let certificateElements = [];
let elementCounter = 0;
let historyStack = [];
let historyIndex = -1;
let templateBasePath = '../Userpage/images/templats/';

// تحديث HTML لقسم الشهادات
const enhancedCertificatesHTML = `
    <div class="section-title">
        <h2>🎨 Mini Canva Pro - Certificate Designer</h2>
        <div style="display: flex; gap: 10px;">
            <button class="btn btn-outline" onclick="undoAction()" title="Undo (Ctrl+Z)">
                <i class="fas fa-undo"></i>
            </button>
            <button class="btn btn-outline" onclick="redoAction()" title="Redo (Ctrl+Y)">
                <i class="fas fa-redo"></i>
            </button>
            <button class="btn btn-outline" onclick="zoomOut()">
                <i class="fas fa-search-minus"></i>
            </button>
            <span id="zoomLevel" style="color: white; padding: 0 10px;">100%</span>
            <button class="btn btn-outline" onclick="zoomIn()">
                <i class="fas fa-search-plus"></i>
            </button>
        </div>
    </div>

    <div class="certificate-designer-pro">
        <!-- الجانب الأيسر: الأدوات -->
        <div class="designer-sidebar">
            <div class="sidebar-tabs">
                <button class="sidebar-tab active" onclick="switchDesignerTab('elements')">
                    <i class="fas fa-cube"></i> Elements
                </button>
                <button class="sidebar-tab" onclick="switchDesignerTab('text')">
                    <i class="fas fa-font"></i> Text
                </button>
                <button class="sidebar-tab" onclick="switchDesignerTab('upload')">
                    <i class="fas fa-cloud-upload-alt"></i> Upload
                </button>
                <button class="sidebar-tab" onclick="switchDesignerTab('background')">
                    <i class="fas fa-image"></i> Background
                </button>
                <button class="sidebar-tab" onclick="switchDesignerTab('layers')">
                    <i class="fas fa-layer-group"></i> Layers
                </button>
            </div>

            <!-- Elements Tab -->
            <div id="elementsTab" class="sidebar-panel active">
                <h4>Templates</h4>
                <div class="templates-grid">
                    <div class="template-item" onclick="loadTemplate(1)">
                        <img src="../Userpage/images/templates/1.png" alt="Template 1">
                        <div>Classic</div>
                    </div>
                    <div class="template-item" onclick="loadTemplate(2)">
                        <img src="../Userpage/images/templates/2.png" alt="Template 2">
                        <div>Modern</div>
                    </div>
                    <div class="template-item" onclick="loadTemplate(3)">
                        <img src="../Userpage/images/templates/3.png" alt="Template 3">
                        <div>Elegant</div>
                    </div>
                    <div class="template-item" onclick="loadTemplate(4)">
                        <img src="../Userpage/images/templates/4.png" alt="Template 4">
                        <div>Professional</div>
                    </div>
                </div>

                <h4 style="margin-top: 20px;">Quick Shapes</h4>
                <div class="shapes-grid">
                    <div class="shape-item" onclick="addShape('rectangle')">
                        <i class="fas fa-square"></i>
                    </div>
                    <div class="shape-item" onclick="addShape('circle')">
                        <i class="fas fa-circle"></i>
                    </div>
                    <div class="shape-item" onclick="addShape('triangle')">
                        <i class="fas fa-play" style="transform: rotate(90deg);"></i>
                    </div>
                    <div class="shape-item" onclick="addShape('line')">
                        <i class="fas fa-minus"></i>
                    </div>
                    <div class="shape-item" onclick="addShape('star')">
                        <i class="fas fa-star"></i>
                    </div>
                    <div class="shape-item" onclick="addShape('heart')">
                        <i class="fas fa-heart"></i>
                    </div>
                </div>

                <h4 style="margin-top: 20px;">Emojis & Icons</h4>
                <div class="emojis-grid">
                    <button class="btn btn-outline btn-sm" onclick="addEmoji('🎉')">🎉</button>
                    <button class="btn btn-outline btn-sm" onclick="addEmoji('🏆')">🏆</button>
                    <button class="btn btn-outline btn-sm" onclick="addEmoji('⭐')">⭐</button>
                    <button class="btn btn-outline btn-sm" onclick="addEmoji('📜')">📜</button>
                    <button class="btn btn-outline btn-sm" onclick="addEmoji('✨')">✨</button>
                    <button class="btn btn-outline btn-sm" onclick="addEmoji('🎓')">🎓</button>
                    <button class="btn btn-outline btn-sm" onclick="addEmoji('💫')">💫</button>
                    <button class="btn btn-outline btn-sm" onclick="addEmoji('🌟')">🌟</button>
                </div>
            </div>

            <!-- Text Tab -->
            <div id="textTab" class="sidebar-panel">
                <div class="form-group">
                    <label>Add Text</label>
                    <button class="btn btn-primary" style="width: 100%;" onclick="addTextElement('Title')">
                        <i class="fas fa-heading"></i> Add Title
                    </button>
                    <button class="btn btn-primary" style="width: 100%; margin-top: 10px;" onclick="addTextElement('Subtitle')">
                        <i class="fas fa-heading"></i> Add Subtitle
                    </button>
                    <button class="btn btn-primary" style="width: 100%; margin-top: 10px;" onclick="addTextElement('Body')">
                        <i class="fas fa-paragraph"></i> Add Body Text
                    </button>
                </div>

                <div id="textProperties" style="${selectedElement ? 'block' : 'none'}">
                    <h4>Text Properties</h4>
                    <div class="form-group">
                        <label>Content</label>
                        <textarea id="textContent" class="form-control" rows="2" onchange="updateSelectedText(this.value)">${selectedElement ? selectedElement.textContent : ''}</textarea>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group half">
                            <label>Font Family</label>
                            <select id="fontFamily" class="form-control" onchange="updateSelectedFont(this.value)">
                                <option value="Inter">Inter</option>
                                <option value="Arial">Arial</option>
                                <option value="Times New Roman">Times New Roman</option>
                                <option value="Courier New">Courier New</option>
                                <option value="Georgia">Georgia</option>
                                <option value="Verdana">Verdana</option>
                                <option value="Impact">Impact</option>
                                <option value="Comic Sans MS">Comic Sans</option>
                            </select>
                        </div>
                        
                        <div class="form-group half">
                            <label>Font Size</label>
                            <input type="number" id="fontSize" class="form-control" min="8" max="200" value="24" onchange="updateSelectedFontSize(this.value)">
                        </div>
                    </div>

                    <div class="form-row">
                        <div class="form-group half">
                            <label>Color</label>
                            <input type="color" id="textColor" class="form-control" value="#000000" onchange="updateSelectedColor(this.value)">
                        </div>
                        
                        <div class="form-group half">
                            <label>Background</label>
                            <input type="color" id="textBgColor" class="form-control" value="#ffffff" onchange="updateSelectedBgColor(this.value)">
                        </div>
                    </div>

                    <div class="form-row">
                        <div class="form-group half">
                            <label>Bold</label>
                            <button id="boldBtn" class="btn btn-outline" onclick="toggleBold()">
                                <i class="fas fa-bold"></i>
                            </button>
                        </div>
                        
                        <div class="form-group half">
                            <label>Italic</label>
                            <button id="italicBtn" class="btn btn-outline" onclick="toggleItalic()">
                                <i class="fas fa-italic"></i>
                            </button>
                        </div>
                    </div>

                    <div class="form-row">
                        <div class="form-group half">
                            <label>Align Left</label>
                            <button class="btn btn-outline" onclick="alignText('left')">
                                <i class="fas fa-align-left"></i>
                            </button>
                        </div>
                        
                        <div class="form-group half">
                            <label>Align Center</label>
                            <button class="btn btn-outline" onclick="alignText('center')">
                                <i class="fas fa-align-center"></i>
                            </button>
                        </div>
                    </div>

                    <div class="form-row">
                        <div class="form-group half">
                            <label>Align Right</label>
                            <button class="btn btn-outline" onclick="alignText('right')">
                                <i class="fas fa-align-right"></i>
                            </button>
                        </div>
                        
                        <div class="form-group half">
                            <label>Justify</label>
                            <button class="btn btn-outline" onclick="alignText('justify')">
                                <i class="fas fa-align-justify"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Upload Tab -->
            <div id="uploadTab" class="sidebar-panel">
                <div class="upload-area" onclick="document.getElementById('imageUpload').click()">
                    <i class="fas fa-cloud-upload-alt"></i>
                    <p>Click to upload or drag & drop</p>
                    <small>PNG, JPG, SVG up to 5MB</small>
                </div>
                <input type="file" id="imageUpload" accept="image/*" style="display: none;" onchange="uploadImage(event)">

                <h4 style="margin-top: 20px;">Uploaded Images</h4>
                <div id="uploadedImages" class="uploaded-images">
                    <!-- Will be populated dynamically -->
                </div>
            </div>

            <!-- Background Tab -->
            <div id="backgroundTab" class="sidebar-panel">
                <h4>Background Color</h4>
                <input type="color" id="bgColor" class="form-control" value="#ffffff" onchange="changeBackgroundColor(this.value)">

                <h4 style="margin-top: 20px;">Background Image</h4>
                <div class="upload-area small" onclick="document.getElementById('bgImageUpload').click()">
                    <i class="fas fa-image"></i>
                    <p>Upload background image</p>
                </div>
                <input type="file" id="bgImageUpload" accept="image/*" style="display: none;" onchange="uploadBackgroundImage(event)">

                <button class="btn btn-outline" style="width: 100%; margin-top: 10px;" onclick="removeBackground()">
                    <i class="fas fa-trash"></i> Remove Background
                </button>
            </div>

            <!-- Layers Tab -->
            <div id="layersTab" class="sidebar-panel">
                <h4>Layer Order</h4>
                <div id="layersList" class="layers-list">
                    <!-- Will be populated dynamically -->
                </div>
                <div style="display: flex; gap: 10px; margin-top: 10px;">
                    <button class="btn btn-outline btn-sm" onclick="moveLayerUp()">
                        <i class="fas fa-arrow-up"></i> Bring Forward
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="moveLayerDown()">
                        <i class="fas fa-arrow-down"></i> Send Backward
                    </button>
                </div>
            </div>
        </div>

        <!-- Canvas Area -->
        <div class="canvas-container">
            <div class="canvas-toolbar">
                <button class="btn btn-outline btn-sm" onclick="deleteSelected()">
                    <i class="fas fa-trash"></i> Delete
                </button>
                <button class="btn btn-outline btn-sm" onclick="duplicateSelected()">
                    <i class="fas fa-copy"></i> Duplicate
                </button>
                <button class="btn btn-outline btn-sm" onclick="lockSelected()">
                    <i class="fas fa-lock"></i> Lock
                </button>
                <div class="zoom-controls">
                    <button class="btn btn-outline btn-sm" onclick="fitToScreen()">
                        <i class="fas fa-compress-arrows-alt"></i>
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="actualSize()">
                        1:1
                    </button>
                </div>
            </div>

            <div id="canvasWrapper" class="canvas-wrapper">
                <div id="certificateCanvas" class="certificate-canvas-pro" style="width: 800px; height: 600px; background-color: #ffffff;">
                    <img id="backgroundImage" class="canvas-background" style="display: none;">
                    
                    <!-- Text Elements -->
                    <div id="certText1" class="canvas-element text-element" style="top: 100px; left: 200px; font-size: 36px; font-weight: bold; color: #000000;">Certificate of Achievement</div>
                    <div id="certText2" class="canvas-element text-element" style="top: 200px; left: 200px; font-size: 28px; font-weight: 600; color: #333333;">Recipient Name</div>
                    <div id="certText3" class="canvas-element text-element" style="top: 300px; left: 200px; font-size: 24px; color: #666666;">Event Name</div>
                    <div id="certText4" class="canvas-element text-element" style="top: 400px; left: 200px; font-size: 18px; color: #999999;">Date</div>
                    
                    <!-- Elements Container -->
                    <div id="elementsContainer"></div>
                </div>
            </div>

            <div class="canvas-statusbar">
                <span id="elementCount">Elements: 4</span>
                <span id="canvasSize">800 x 600</span>
            </div>
        </div>
    </div>

    <div style="margin-top: 30px;">
        <h3 style="color: white; margin-bottom: 20px;">📂 My Certificates</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px;" id="certificatesGallery"></div>
    </div>
`;

// تحديث قسم الشهادات
document.addEventListener('DOMContentLoaded', function() {
    const certSection = document.getElementById('certificates');
    if (certSection) {
        certSection.innerHTML = enhancedCertificatesHTML;
    }
    initCanvas();
    loadCertificatesGallery();
});

// تهيئة الكانفاس
function initCanvas() {
    makeElementsDraggable();
    updateLayersList();
    saveState();
}

// جعل العناصر قابلة للسحب والتحريك
function makeElementsDraggable() {
    const canvas = document.getElementById('certificateCanvas');
    const elements = document.querySelectorAll('.canvas-element');
    
    elements.forEach(element => {
        // إزالة المستمعات القديمة
        element.removeEventListener('mousedown', startDrag);
        element.removeEventListener('click', selectElement);
        
        // إضافة مستمعات جديدة
        element.addEventListener('mousedown', startDrag);
        element.addEventListener('click', selectElement);
        
        // إضافة مقابض التحكم في الحجم
        addResizeHandles(element);
    });
}

// إضافة مقابض التحكم في الحجم
function addResizeHandles(element) {
    // إزالة المقابض القديمة
    const oldHandles = element.querySelectorAll('.resize-handle');
    oldHandles.forEach(h => h.remove());
    
    // إضافة مقابض جديدة
    const positions = ['nw', 'ne', 'sw', 'se'];
    positions.forEach(pos => {
        const handle = document.createElement('div');
        handle.className = `resize-handle ${pos}`;
        handle.addEventListener('mousedown', (e) => startResize(e, element, pos));
        element.appendChild(handle);
    });
}

// بدء السحب
function startDrag(e) {
    if (e.target.classList.contains('resize-handle')) return;
    
    const element = e.target.closest('.canvas-element');
    if (!element) return;
    
    e.preventDefault();
    
    const rect = element.getBoundingClientRect();
    const canvasRect = document.getElementById('certificateCanvas').getBoundingClientRect();
    
    const offsetX = e.clientX - rect.left;
    const offsetY = e.clientY - rect.top;
    
    function onMouseMove(e) {
        const newLeft = e.clientX - canvasRect.left - offsetX;
        const newTop = e.clientY - canvasRect.top - offsetY;
        
        // الحدود
        const maxLeft = canvasRect.width - element.offsetWidth;
        const maxTop = canvasRect.height - element.offsetHeight;
        
        element.style.left = Math.max(0, Math.min(newLeft, maxLeft)) + 'px';
        element.style.top = Math.max(0, Math.min(newTop, maxTop)) + 'px';
        
        // تحديث الخصائص
        updateElementProperties(element);
    }
    
    function onMouseUp() {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        saveState();
    }
    
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    
    selectElement(e);
}

// بدء تغيير الحجم
function startResize(e, element, position) {
    e.preventDefault();
    e.stopPropagation();
    
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = element.offsetWidth;
    const startHeight = element.offsetHeight;
    const startLeft = parseInt(element.style.left) || 0;
    const startTop = parseInt(element.style.top) || 0;
    
    function onMouseMove(e) {
        const deltaX = e.clientX - startX;
        const deltaY = e.clientY - startY;
        
        let newWidth = startWidth;
        let newHeight = startHeight;
        let newLeft = startLeft;
        let newTop = startTop;
        
        if (position.includes('e')) {
            newWidth = Math.max(50, startWidth + deltaX);
        }
        if (position.includes('w')) {
            newWidth = Math.max(50, startWidth - deltaX);
            newLeft = startLeft + deltaX;
        }
        if (position.includes('s')) {
            newHeight = Math.max(50, startHeight + deltaY);
        }
        if (position.includes('n')) {
            newHeight = Math.max(50, startHeight - deltaY);
            newTop = startTop + deltaY;
        }
        
        element.style.width = newWidth + 'px';
        element.style.height = newHeight + 'px';
        element.style.left = newLeft + 'px';
        element.style.top = newTop + 'px';
        
        // تحديث حجم النص
        if (element.classList.contains('text-element')) {
            const fontSize = parseInt(getComputedStyle(element).fontSize);
            element.style.fontSize = fontSize + 'px';
        }
    }
    
    function onMouseUp() {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        saveState();
    }
    
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
}

// تحديد عنصر
function selectElement(e) {
    const element = e.target.closest('.canvas-element');
    if (!element) return;
    
    // إزالة التحديد السابق
    document.querySelectorAll('.canvas-element.selected').forEach(el => {
        el.classList.remove('selected');
    });
    
    // تحديد العنصر الحالي
    element.classList.add('selected');
    selectedElement = element;
    
    // تحديث خصائص النص
    updatePropertiesPanel(element);
}

// تحديث لوحة الخصائص
function updatePropertiesPanel(element) {
    if (!element) return;
    
    if (element.classList.contains('text-element')) {
        document.getElementById('textContent').value = element.textContent;
        document.getElementById('fontFamily').value = getComputedStyle(element).fontFamily.replace(/['"]/g, '');
        document.getElementById('fontSize').value = parseInt(getComputedStyle(element).fontSize);
        document.getElementById('textColor').value = rgbToHex(getComputedStyle(element).color);
        
        // تحديث أزرار التنسيق
        const fontWeight = getComputedStyle(element).fontWeight;
        document.getElementById('boldBtn').classList.toggle('active', fontWeight === 'bold' || fontWeight === '700');
        
        const fontStyle = getComputedStyle(element).fontStyle;
        document.getElementById('italicBtn').classList.toggle('active', fontStyle === 'italic');
    }
}

// تحديث النص المحدد
function updateSelectedText(value) {
    if (selectedElement && selectedElement.classList.contains('text-element')) {
        selectedElement.textContent = value;
        saveState();
    }
}

// تحديث خط النص
function updateSelectedFont(font) {
    if (selectedElement && selectedElement.classList.contains('text-element')) {
        selectedElement.style.fontFamily = font;
        saveState();
    }
}

// تحديث حجم النص
function updateSelectedFontSize(size) {
    if (selectedElement && selectedElement.classList.contains('text-element')) {
        selectedElement.style.fontSize = size + 'px';
        saveState();
    }
}

// تحديث لون النص
function updateSelectedColor(color) {
    if (selectedElement && selectedElement.classList.contains('text-element')) {
        selectedElement.style.color = color;
        saveState();
    }
}

// تحديث لون الخلفية
function updateSelectedBgColor(color) {
    if (selectedElement) {
        selectedElement.style.backgroundColor = color;
        saveState();
    }
}

// تبديل الخط العريض
function toggleBold() {
    if (selectedElement && selectedElement.classList.contains('text-element')) {
        const currentWeight = getComputedStyle(selectedElement).fontWeight;
        selectedElement.style.fontWeight = (currentWeight === 'bold' || currentWeight === '700') ? 'normal' : 'bold';
        updatePropertiesPanel(selectedElement);
        saveState();
    }
}

// تبديل الخط المائل
function toggleItalic() {
    if (selectedElement && selectedElement.classList.contains('text-element')) {
        const currentStyle = getComputedStyle(selectedElement).fontStyle;
        selectedElement.style.fontStyle = currentStyle === 'italic' ? 'normal' : 'italic';
        updatePropertiesPanel(selectedElement);
        saveState();
    }
}

// محاذاة النص
function alignText(alignment) {
    if (selectedElement && selectedElement.classList.contains('text-element')) {
        selectedElement.style.textAlign = alignment;
        saveState();
    }
}

// إضافة عنصر نصي
function addTextElement(type) {
    const canvas = document.getElementById('certificateCanvas');
    const elementId = 'text_' + Date.now();
    
    let text = '';
    let fontSize = 24;
    let fontWeight = 'normal';
    
    switch(type) {
        case 'Title':
            text = 'New Title';
            fontSize = 48;
            fontWeight = 'bold';
            break;
        case 'Subtitle':
            text = 'New Subtitle';
            fontSize = 32;
            fontWeight = '600';
            break;
        default:
            text = 'New Text';
            fontSize = 20;
    }
    
    const newElement = document.createElement('div');
    newElement.id = elementId;
    newElement.className = 'canvas-element text-element';
    newElement.style.cssText = `
        position: absolute;
        left: 50px;
        top: 50px;
        font-size: ${fontSize}px;
        font-weight: ${fontWeight};
        color: #000000;
        cursor: move;
        user-select: none;
        z-index: ${Date.now()};
    `;
    newElement.textContent = text;
    
    canvas.appendChild(newElement);
    makeElementsDraggable();
    selectElement({ target: newElement });
    saveState();
    updateLayersList();
}

// إضافة شكل
function addShape(shape) {
    const canvas = document.getElementById('certificateCanvas');
    const elementId = 'shape_' + Date.now();
    
    const newElement = document.createElement('div');
    newElement.id = elementId;
    newElement.className = 'canvas-element shape-element';
    newElement.style.cssText = `
        position: absolute;
        left: 50px;
        top: 50px;
        width: 100px;
        height: 100px;
        background-color: #667eea;
        cursor: move;
        z-index: ${Date.now()};
    `;
    
    switch(shape) {
        case 'circle':
            newElement.style.borderRadius = '50%';
            break;
        case 'triangle':
            newElement.style.width = '0';
            newElement.style.height = '0';
            newElement.style.backgroundColor = 'transparent';
            newElement.style.borderLeft = '50px solid transparent';
            newElement.style.borderRight = '50px solid transparent';
            newElement.style.borderBottom = '100px solid #667eea';
            break;
        case 'line':
            newElement.style.width = '200px';
            newElement.style.height = '2px';
            newElement.style.backgroundColor = '#000000';
            break;
        case 'star':
            newElement.innerHTML = '⭐';
            newElement.style.fontSize = '80px';
            newElement.style.backgroundColor = 'transparent';
            break;
        case 'heart':
            newElement.innerHTML = '❤️';
            newElement.style.fontSize = '80px';
            newElement.style.backgroundColor = 'transparent';
            break;
    }
    
    canvas.appendChild(newElement);
    makeElementsDraggable();
    selectElement({ target: newElement });
    saveState();
    updateLayersList();
}

// إضافة إيموجي
function addEmoji(emoji) {
    const canvas = document.getElementById('certificateCanvas');
    const elementId = 'emoji_' + Date.now();
    
    const newElement = document.createElement('div');
    newElement.id = elementId;
    newElement.className = 'canvas-element text-element';
    newElement.style.cssText = `
        position: absolute;
        left: 50px;
        top: 50px;
        font-size: 64px;
        cursor: move;
        user-select: none;
        z-index: ${Date.now()};
    `;
    newElement.textContent = emoji;
    
    canvas.appendChild(newElement);
    makeElementsDraggable();
    selectElement({ target: newElement });
    saveState();
    updateLayersList();
}

// رفع صورة
function uploadImage(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
        showToast('Please select an image file', 'error');
        return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
        showToast('Image must be less than 5MB', 'error');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const canvas = document.getElementById('certificateCanvas');
        const elementId = 'image_' + Date.now();
        
        const img = document.createElement('img');
        img.id = elementId;
        img.className = 'canvas-element image-element';
        img.src = e.target.result;
        img.style.cssText = `
            position: absolute;
            left: 50px;
            top: 50px;
            width: 200px;
            height: auto;
            cursor: move;
            z-index: ${Date.now()};
        `;
        
        canvas.appendChild(img);
        makeElementsDraggable();
        selectElement({ target: img });
        saveState();
        updateLayersList();
        
        // إضافة للقائمة
        addToUploadedImages(e.target.result);
    };
    
    reader.readAsDataURL(file);
}

// إضافة صورة مرفوعة للقائمة
function addToUploadedImages(src) {
    const container = document.getElementById('uploadedImages');
    if (!container) return;
    
    const imgDiv = document.createElement('div');
    imgDiv.className = 'uploaded-image-item';
    imgDiv.innerHTML = `<img src="${src}" onclick="addImageToCanvas('${src}')">`;
    container.appendChild(imgDiv);
}

// إضافة صورة للكانفاس من القائمة
function addImageToCanvas(src) {
    const canvas = document.getElementById('certificateCanvas');
    const elementId = 'image_' + Date.now();
    
    const img = document.createElement('img');
    img.id = elementId;
    img.className = 'canvas-element image-element';
    img.src = src;
    img.style.cssText = `
        position: absolute;
        left: 50px;
        top: 50px;
        width: 200px;
        height: auto;
        cursor: move;
        z-index: ${Date.now()};
    `;
    
    canvas.appendChild(img);
    makeElementsDraggable();
    selectElement({ target: img });
    saveState();
    updateLayersList();
}

// تغيير لون الخلفية
function changeBackgroundColor(color) {
    const canvas = document.getElementById('certificateCanvas');
    canvas.style.backgroundColor = color;
    saveState();
}

// رفع صورة خلفية
function uploadBackgroundImage(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const bgImage = document.getElementById('backgroundImage');
        bgImage.src = e.target.result;
        bgImage.style.display = 'block';
        bgImage.style.width = '100%';
        bgImage.style.height = '100%';
        bgImage.style.objectFit = 'cover';
        saveState();
    };
    
    reader.readAsDataURL(file);
}

// إزالة الخلفية
function removeBackground() {
    const canvas = document.getElementById('certificateCanvas');
    const bgImage = document.getElementById('backgroundImage');
    
    canvas.style.backgroundColor = '#ffffff';
    bgImage.style.display = 'none';
    bgImage.src = '';
    saveState();
}

// تحديث قائمة الطبقات
function updateLayersList() {
    const layersList = document.getElementById('layersList');
    if (!layersList) return;
    
    const elements = Array.from(document.querySelectorAll('#certificateCanvas > .canvas-element'));
    
    layersList.innerHTML = elements.reverse().map((el, index) => `
        <div class="layer-item ${el === selectedElement ? 'active' : ''}" onclick="selectLayer(${index})">
            <i class="fas ${el.classList.contains('text-element') ? 'fa-font' : el.classList.contains('image-element') ? 'fa-image' : 'fa-shape'}"></i>
            <span>${el.id || 'Element'}</span>
            <button class="btn btn-outline btn-sm" onclick="deleteLayer(${index}); event.stopPropagation();">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `).join('');
}

// تحديد طبقة
function selectLayer(index) {
    const elements = Array.from(document.querySelectorAll('#certificateCanvas > .canvas-element'));
    const element = elements[elements.length - 1 - index];
    if (element) {
        selectElement({ target: element });
    }
}

// حذف طبقة
function deleteLayer(index) {
    const elements = Array.from(document.querySelectorAll('#certificateCanvas > .canvas-element'));
    const element = elements[elements.length - 1 - index];
    if (element) {
        element.remove();
        if (selectedElement === element) {
            selectedElement = null;
        }
        updateLayersList();
        saveState();
    }
}

// رفع الطبقة
function moveLayerUp() {
    if (!selectedElement) return;
    
    const parent = selectedElement.parentNode;
    const next = selectedElement.nextSibling;
    
    if (next) {
        parent.insertBefore(next, selectedElement);
        updateLayersList();
        saveState();
    }
}

// خفض الطبقة
function moveLayerDown() {
    if (!selectedElement) return;
    
    const parent = selectedElement.parentNode;
    const prev = selectedElement.previousSibling;
    
    if (prev) {
        parent.insertBefore(selectedElement, prev);
        updateLayersList();
        saveState();
    }
}

// حذف العنصر المحدد
function deleteSelected() {
    if (selectedElement) {
        selectedElement.remove();
        selectedElement = null;
        updateLayersList();
        saveState();
    }
}

// نسخ العنصر المحدد
function duplicateSelected() {
    if (!selectedElement) return;
    
    const clone = selectedElement.cloneNode(true);
    clone.id = 'clone_' + Date.now();
    clone.style.left = (parseInt(selectedElement.style.left) + 20) + 'px';
    clone.style.top = (parseInt(selectedElement.style.top) + 20) + 'px';
    
    selectedElement.parentNode.appendChild(clone);
    makeElementsDraggable();
    selectElement({ target: clone });
    saveState();
    updateLayersList();
}

// قفل العنصر المحدد
function lockSelected() {
    if (!selectedElement) return;
    
    selectedElement.style.pointerEvents = selectedElement.style.pointerEvents === 'none' ? 'auto' : 'none';
    selectedElement.style.opacity = selectedElement.style.pointerEvents === 'none' ? '0.7' : '1';
}
// استبدل دالة loadTemplate الموجودة بهذه النسخة
async function loadTemplate(templateNum) {
    console.log('=== loadTemplate CALLED with templateNum:', templateNum);
    window.currentTemplate = templateNum;
    
    const templateDimensions = {
        1: { width: 800, height: 600, name: 'Classic' },
        2: { width: 800, height: 600, name: 'Modern' },
        3: { width: 1024, height: 768, name: 'Elegant' },
        4: { width: 1200, height: 800, name: 'Professional' }
    };
    
    const dims = templateDimensions[templateNum] || { width: 800, height: 600 };
    
    // تحميل الصورة وتحويلها إلى Base64
    const imageUrl = `../Userpage/images/templates/${templateNum}.png`;
    
    try {
        const base64Image = await loadImageAsBase64(imageUrl);
        
        const bgImage = document.getElementById('backgroundImage');
        bgImage.src = base64Image;
        bgImage.style.display = 'block';
        bgImage.style.width = '100%';
        bgImage.style.height = '100%';
        bgImage.style.objectFit = 'cover';
        
        const canvas = document.getElementById('certificateCanvas');
        canvas.style.width = dims.width + 'px';
        canvas.style.height = dims.height + 'px';
        
        // إزالة العناصر القديمة
        const elements = canvas.querySelectorAll('.canvas-element:not(#backgroundImage)');
        elements.forEach(el => el.remove());
        
        setTimeout(() => {
            addDefaultElements(templateNum);
        }, 100);
        
        console.log(`Template ${templateNum} selected, currentTemplate = ${window.currentTemplate}`);
        showToast(`Template ${templateNum} (${dims.width}x${dims.height}) loaded`, 'success');
        saveState();
        
    } catch (error) {
        console.error('Error loading template:', error);
        showToast('Failed to load template image', 'error');
    }
}

// دالة مساعدة لتحويل الصورة إلى Base64
function loadImageAsBase64(url) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        
        img.onload = function() {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const base64Data = canvas.toDataURL('image/png');
            resolve(base64Data);
        };
        
        img.onerror = function() {
            reject(new Error(`Failed to load image: ${url}`));
        };
        
        img.src = url;
    });
}
// إضافة عناصر افتراضية حسب القالب
function addDefaultElements(templateNum) {
    const canvas = document.getElementById('certificateCanvas');
    
    // عناصر مشتركة في جميع القوالب
    addTextElementAt('Certificate of Achievement', 200, 100, 36, 'bold');
    addTextElementAt('Recipient Name', 200, 200, 28, '600');
    addTextElementAt('Event Name', 200, 300, 24, 'normal');
    addTextElementAt(new Date().toLocaleDateString(), 200, 400, 18, 'normal');
}

// إضافة عنصر نصي في موقع محدد
function addTextElementAt(text, left, top, fontSize, fontWeight) {
    const canvas = document.getElementById('certificateCanvas');
    const elementId = 'text_' + Date.now() + Math.random();
    
    const newElement = document.createElement('div');
    newElement.id = elementId;
    newElement.className = 'canvas-element text-element';
    newElement.style.cssText = `
        position: absolute;
        left: ${left}px;
        top: ${top}px;
        font-size: ${fontSize}px;
        font-weight: ${fontWeight};
        color: #000000;
        cursor: move;
        user-select: none;
        z-index: ${Date.now()};
        text-shadow: 1px 1px 2px rgba(0,0,0,0.3);
    `;
    newElement.textContent = text;
    
    canvas.appendChild(newElement);
    makeElementsDraggable();
    updateLayersList();
}
// أضف هذه الدالة في أي مكان مناسب في enhanced-certificates.js
function updateElementProperties(element) {
    if (!element) return;
    
    // تحديث الخصائص في لوحة التحكم إذا كانت موجودة
    if (element.classList.contains('text-element')) {
        const textContentArea = document.getElementById('textContent');
        const fontFamilySelect = document.getElementById('fontFamily');
        const fontSizeInput = document.getElementById('fontSize');
        const textColorInput = document.getElementById('textColor');
        
        if (textContentArea) textContentArea.value = element.textContent;
        if (fontFamilySelect) fontFamilySelect.value = getComputedStyle(element).fontFamily.replace(/['"]/g, '');
        if (fontSizeInput) fontSizeInput.value = parseInt(getComputedStyle(element).fontSize);
        if (textColorInput) textColorInput.value = rgbToHex(getComputedStyle(element).color);
    }
}
function updateTemplateThumbnails() {
    const templatesGrid = document.querySelector('.templates-grid');
    if (!templatesGrid) return;
    
    templatesGrid.innerHTML = `
        <div class="template-item" onclick="loadTemplate(1)">
            <img src="../Userpage/images/templates/thumb1.jpg" alt="Template 1" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%2280%22><rect width=%22100%22 height=%2280%22 fill=%22%23034091%22/><text x=%2210%22 y=%2245%22 fill=%22white%22 font-size=%2220%22>1</text></svg>'">
            <div>Classic</div>
        </div>
        <div class="template-item" onclick="loadTemplate(2)">
            <img src="../Userpage/images/templates/thumb2.jpg" alt="Template 2" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%2280%22><rect width=%22100%22 height=%2280%22 fill=%22%2309997a%22/><text x=%2210%22 y=%2245%22 fill=%22white%22 font-size=%2220%22>2</text></svg>'">
            <div>Modern</div>
        </div>
        <div class="template-item" onclick="loadTemplate(3)">
            <img src="../Userpage/images/templates/thumb3.jpg" alt="Template 3" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%2280%22><rect width=%22100%22 height=%2280%22 fill=%22%237928ca%22/><text x=%2210%22 y=%2245%22 fill=%22white%22 font-size=%2220%22>3</text></svg>'">
            <div>Elegant</div>
        </div>
        <div class="template-item" onclick="loadTemplate(4)">
            <img src="../Userpage/images/templates/thumb4.jpg" alt="Template 4" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%2280%22><rect width=%22100%22 height=%2280%22 fill=%22%23f59e0b%22/><text x=%2210%22 y=%2245%22 fill=%22white%22 font-size=%2220%22>4</text></svg>'">
            <div>Professional</div>
        </div>
    `;
}
// حفظ الحالة للـ Undo
function saveState() {
    const canvas = document.getElementById('certificateCanvas');
    const state = canvas.innerHTML;
    
    // إزالة الحالات القديمة بعد الحالة الحالية
    if (historyIndex < historyStack.length - 1) {
        historyStack = historyStack.slice(0, historyIndex + 1);
    }
    
    historyStack.push(state);
    historyIndex = historyStack.length - 1;
    // تحديث عدد العناصر
    const elementCount = canvas.querySelectorAll('.canvas-element:not(#backgroundImage)').length;
    const countDisplay = document.getElementById('elementCount');
    if (countDisplay) {
        countDisplay.textContent = `Elements: ${elementCount}`;
    }
}

// تراجع عن الإجراء (Undo)
function undoAction() {
    if (historyIndex > 0) {
        historyIndex--;
        loadState(historyStack[historyIndex]);
    }
}

// إعادة الإجراء (Redo)
function redoAction() {
    if (historyIndex < historyStack.length - 1) {
        historyIndex++;
        loadState(historyStack[historyIndex]);
    }
}

// تحميل حالة محفوظة
function loadState(state) {
    const canvas = document.getElementById('certificateCanvas');
    const bgImage = document.getElementById('backgroundImage');
    const bgImageClone = bgImage.cloneNode(true);
    
    canvas.innerHTML = state;
    
    // استعادة صورة الخلفية
    if (!canvas.querySelector('#backgroundImage')) {
        canvas.appendChild(bgImageClone);
    }
    
    makeElementsDraggable();
    updateLayersList();
    selectedElement = null;
}

// تكبير العرض
function zoomIn() {
    const wrapper = document.getElementById('canvasWrapper');
    const currentScale = parseFloat(wrapper.style.transform?.match(/scale\(([^)]+)\)/)?.[1] || 1);
    const newScale = Math.min(currentScale + 0.1, 2);
    wrapper.style.transform = `scale(${newScale})`;
    document.getElementById('zoomLevel').textContent = Math.round(newScale * 100) + '%';
}

// تصغير العرض
function zoomOut() {
    const wrapper = document.getElementById('canvasWrapper');
    const currentScale = parseFloat(wrapper.style.transform?.match(/scale\(([^)]+)\)/)?.[1] || 1);
    const newScale = Math.max(currentScale - 0.1, 0.5);
    wrapper.style.transform = `scale(${newScale})`;
    document.getElementById('zoomLevel').textContent = Math.round(newScale * 100) + '%';
}

// ملاءمة الشاشة
function fitToScreen() {
    const wrapper = document.getElementById('canvasWrapper');
    wrapper.style.transform = 'scale(1)';
    document.getElementById('zoomLevel').textContent = '100%';
}

// حجم فعلي
function actualSize() {
    fitToScreen();
}

// تبديل تبويب المصمم
function switchDesignerTab(tab) {
    // تحديث الأزرار
    document.querySelectorAll('.sidebar-tab').forEach(btn => {
        btn.classList.remove('active');
    });
    event.currentTarget.classList.add('active');
    
    // تحديث اللوحات
    document.querySelectorAll('.sidebar-panel').forEach(panel => {
        panel.classList.remove('active');
    });
    document.getElementById(tab + 'Tab').classList.add('active');
}

// تحسين وظيفة تنزيل الشهادة
function downloadCertificate() {
    const canvas = document.getElementById('certificateCanvas');
    
    showToast('Generating certificate...', 'info');
    
    // استخدام html2canvas لالتقاط الشهادة
    html2canvas(canvas, {
        scale: 2,
        backgroundColor: null,
        logging: false,
        allowTaint: true,
        useCORS: true,
        windowWidth: canvas.scrollWidth,
        windowHeight: canvas.scrollHeight
    }).then(capturedCanvas => {
        const link = document.createElement('a');
        const template = currentTemplate || 1;
        link.download = `certificate-template-${template}-${Date.now()}.png`;
        link.href = capturedCanvas.toDataURL('image/png');
        link.click();
        
        showToast('Certificate downloaded successfully!', 'success');
    }).catch(error => {
        showToast('Error generating certificate', 'error');
        console.error(error);
    });
}

// حفظ الشهادة
function saveCertificate() {
    const canvas = document.getElementById('certificateCanvas');
    const title = document.querySelector('#certText1')?.textContent || 'Certificate';
    const recipient = document.querySelector('#certText2')?.textContent || 'Recipient';
    const event = document.querySelector('#certText3')?.textContent || 'Event';
    const date = document.querySelector('#certText4')?.textContent || new Date().toLocaleDateString();
    
    html2canvas(canvas, {
        scale: 2,
        backgroundColor: null,
        logging: false,
        allowTaint: true,
        useCORS: true
    }).then(canvas => {
        const certificateData = {
            id: certificates.length + 1,
            title: title,
            recipient: recipient,
            event: event,
            date: date,
            template: currentTemplate || 1,
            imageData: canvas.toDataURL('image/png'),
            createdAt: new Date().toISOString()
        };
        
        certificates.push(certificateData);
        loadCertificatesGallery();
        
        showToast('Certificate saved to gallery!', 'success');
    });
}

// تحويل RGB إلى HEX
function rgbToHex(rgb) {
    if (!rgb || rgb === '') return '#000000';
    if (rgb.startsWith('#')) return rgb;
    
    const match = rgb.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    if (!match) return '#000000';
    
    const r = parseInt(match[1]).toString(16).padStart(2, '0');
    const g = parseInt(match[2]).toString(16).padStart(2, '0');
    const b = parseInt(match[3]).toString(16).padStart(2, '0');
    
    return '#' + r + g + b;
}

// تحميل معرض الشهادات
function loadCertificatesGallery() {
    const gallery = document.getElementById('certificatesGallery');
    if (!gallery) return;
    
    if (certificates.length === 0) {
        gallery.innerHTML = '<p style="color: white; text-align: center; padding: 3rem;">No certificates yet. Create your first design!</p>';
        return;
    }
    
    gallery.innerHTML = certificates.slice().reverse().map(cert => `
        <div class="certificate-gallery-item">
            <img src="${cert.imageData || 'images/certificates/thumb' + (cert.template || 1) + '.jpg'}" alt="${cert.title}">
            <div class="gallery-item-overlay">
                <h4>${cert.title}</h4>
                <p>${cert.recipient}</p>
                <p class="date">${cert.date}</p>
                <div class="gallery-actions">
                    <button class="btn btn-primary btn-sm" onclick="editCertificate(${cert.id})">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="downloadCertificateById(${cert.id})">
                        <i class="fas fa-download"></i>
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="deleteCertificate(${cert.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// تعديل شهادة محفوظة
function editCertificate(certId) {
    const cert = certificates.find(c => c.id === certId);
    if (!cert) return;
    
    // تحميل الشهادة في المصمم
    showSection('certificates');
    
    setTimeout(() => {
        if (cert.imageData) {
            // TODO: تحميل الصورة في المصمم
            showToast('Certificate loaded for editing', 'success');
        }
    }, 500);
}

// تنزيل شهادة من المعرض
function downloadCertificateById(certId) {
    const cert = certificates.find(c => c.id === certId);
    if (cert && cert.imageData) {
        const link = document.createElement('a');
        link.download = `certificate-${cert.recipient}-${cert.event}.png`;
        link.href = cert.imageData;
        link.click();
        showToast('Certificate downloaded!', 'success');
    }
}

// حذف شهادة
function deleteCertificate(certId) {
    if (confirm('Are you sure you want to delete this certificate?')) {
        const index = certificates.findIndex(c => c.id === certId);
        if (index !== -1) {
            certificates.splice(index, 1);
            loadCertificatesGallery();
            showToast('Certificate deleted', 'success');
        }
    }
}

// إضافة CSS محسن للمصمم
const designerStyles = document.createElement('style');
designerStyles.textContent = `
    .certificate-designer-pro {
        display: grid;
        grid-template-columns: 300px 1fr;
        gap: 20px;
        background: rgba(255, 255, 255, 0.1);
        backdrop-filter: blur(12px);
        border: 1px solid var(--glass-border);
        border-radius: var(--border-radius-xl);
        padding: 20px;
        min-height: 700px;
    }

    .designer-sidebar {
        background: rgba(0, 0, 0, 0.2);
        border-radius: var(--border-radius-lg);
        padding: 20px;
        overflow-y: auto;
        max-height: 800px;
    }

    .sidebar-tabs {
        display: flex;
        gap: 5px;
        margin-bottom: 20px;
        flex-wrap: wrap;
    }

    .sidebar-tab {
        flex: 1;
        padding: 10px;
        background: transparent;
        border: 1px solid var(--glass-border);
        border-radius: 30px;
        color: white;
        cursor: pointer;
        transition: all 0.3s;
        font-size: 0.8rem;
        white-space: nowrap;
    }

    .sidebar-tab:hover {
        background: rgba(255, 255, 255, 0.1);
    }

    .sidebar-tab.active {
        background: var(--primary-gradient);
        border-color: transparent;
    }

    .sidebar-panel {
        display: none;
    }

    .sidebar-panel.active {
        display: block;
        animation: fadeIn 0.3s ease;
    }

    .sidebar-panel h4 {
        color: white;
        margin: 15px 0 10px;
        font-size: 1rem;
    }

    .templates-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
    }

    .template-item {
        cursor: pointer;
        border: 2px solid transparent;
        border-radius: 12px;
        overflow: hidden;
        transition: all 0.3s;
        text-align: center;
    }

    .template-item:hover {
        transform: translateY(-5px);
        border-color: var(--primary);
    }

    .template-item img {
        width: 100%;
        height: 80px;
        object-fit: cover;
    }

    .template-item div {
        background: var(--primary-gradient);
        color: white;
        padding: 5px;
        font-size: 0.8rem;
    }

    .shapes-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
    }

    .shape-item {
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid var(--glass-border);
        border-radius: 12px;
        padding: 15px;
        text-align: center;
        cursor: pointer;
        transition: all 0.3s;
        color: white;
        font-size: 1.5rem;
    }

    .shape-item:hover {
        background: rgba(255, 255, 255, 0.2);
        transform: scale(1.05);
        border-color: var(--primary);
    }

    .emojis-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 5px;
    }

    .emojis-grid .btn {
        font-size: 1.2rem;
        padding: 10px;
    }

    .upload-area {
        background: rgba(255, 255, 255, 0.05);
        border: 2px dashed var(--glass-border);
        border-radius: 16px;
        padding: 30px 20px;
        text-align: center;
        cursor: pointer;
        transition: all 0.3s;
    }

    .upload-area:hover {
        background: rgba(255, 255, 255, 0.1);
        border-color: var(--primary);
    }

    .upload-area i {
        font-size: 3rem;
        color: var(--primary);
        margin-bottom: 10px;
    }

    .upload-area p {
        color: white;
        margin-bottom: 5px;
    }

    .upload-area small {
        color: rgba(255, 255, 255, 0.6);
    }

    .upload-area.small {
        padding: 15px;
    }

    .upload-area.small i {
        font-size: 2rem;
    }

    .uploaded-images {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
        margin-top: 10px;
    }

    .uploaded-image-item {
        background: rgba(255, 255, 255, 0.1);
        border-radius: 8px;
        overflow: hidden;
        cursor: pointer;
        transition: all 0.3s;
    }

    .uploaded-image-item:hover {
        transform: scale(1.05);
        border: 2px solid var(--primary);
    }

    .uploaded-image-item img {
        width: 100%;
        height: 60px;
        object-fit: cover;
    }

    .canvas-container {
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .canvas-toolbar {
        display: flex;
        gap: 10px;
        padding: 10px;
        background: rgba(0, 0, 0, 0.2);
        border-radius: 40px;
        justify-content: space-between;
    }

    .canvas-wrapper {
        background: rgba(0, 0, 0, 0.3);
        border-radius: var(--border-radius-lg);
        padding: 20px;
        overflow: auto;
        min-height: 600px;
        display: flex;
        justify-content: center;
        align-items: center;
        transition: transform 0.3s ease;
    }

    .certificate-canvas-pro {
        position: relative;
        width: 800px;
        height: 600px;
        background: white;
        box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
        border-radius: 15px;
        overflow: hidden;
        margin: 0 auto;
    }

    .canvas-background {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        pointer-events: none;
    }

    .canvas-element {
        position: absolute;
        cursor: move;
        user-select: none;
        transition: outline 0.2s;
    }

    .canvas-element.selected {
        outline: 3px solid var(--primary);
        outline-offset: 2px;
    }

    .canvas-element.text-element {
        white-space: nowrap;
        padding: 5px;
    }

    .canvas-element.image-element {
        max-width: 100%;
        height: auto;
    }

    .resize-handle {
        position: absolute;
        width: 10px;
        height: 10px;
        background: white;
        border: 2px solid var(--primary);
        border-radius: 50%;
        z-index: 1000;
        display: none;
    }

    .canvas-element.selected .resize-handle {
        display: block;
    }

    .resize-handle.nw {
        top: -5px;
        left: -5px;
        cursor: nw-resize;
    }

    .resize-handle.ne {
        top: -5px;
        right: -5px;
        cursor: ne-resize;
    }

    .resize-handle.sw {
        bottom: -5px;
        left: -5px;
        cursor: sw-resize;
    }

    .resize-handle.se {
        bottom: -5px;
        right: -5px;
        cursor: se-resize;
    }

    .canvas-statusbar {
        display: flex;
        justify-content: space-between;
        padding: 10px;
        background: rgba(0, 0, 0, 0.2);
        border-radius: 30px;
        color: white;
        font-size: 0.9rem;
    }

    .layers-list {
        max-height: 300px;
        overflow-y: auto;
    }

    .layer-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid var(--glass-border);
        border-radius: 8px;
        margin-bottom: 5px;
        cursor: pointer;
        transition: all 0.3s;
    }

    .layer-item:hover {
        background: rgba(255, 255, 255, 0.1);
    }

    .layer-item.active {
        background: var(--primary-gradient);
        border-color: transparent;
    }

    .layer-item i {
        width: 20px;
        color: var(--primary);
    }

    .layer-item.active i {
        color: white;
    }

    .layer-item span {
        flex: 1;
        color: white;
        font-size: 0.9rem;
    }

    .form-row {
        display: flex;
        gap: 10px;
        margin-bottom: 10px;
    }

    .form-group.half {
        flex: 1;
    }

    .form-group label {
        display: block;
        color: white;
        margin-bottom: 5px;
        font-size: 0.8rem;
    }

    .btn.active {
        background: var(--primary-gradient);
        color: white;
    }

    .certificate-gallery-item {
        position: relative;
        background: white;
        border-radius: 15px;
        overflow: hidden;
        box-shadow: 0 5px 20px rgba(0,0,0,0.1);
        aspect-ratio: 4/3;
    }

    .certificate-gallery-item img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    .gallery-item-overlay {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(to top, rgba(0,0,0,0.9), transparent);
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        padding: 15px;
        opacity: 0;
        transition: opacity 0.3s;
    }

    .certificate-gallery-item:hover .gallery-item-overlay {
        opacity: 1;
    }

    .gallery-item-overlay h4 {
        color: white;
        margin-bottom: 5px;
        font-size: 1rem;
    }

    .gallery-item-overlay p {
        color: rgba(255,255,255,0.8);
        font-size: 0.9rem;
        margin: 2px 0;
    }

    .gallery-item-overlay .date {
        color: rgba(255,255,255,0.6);
        font-size: 0.8rem;
        margin-bottom: 10px;
    }

    .gallery-actions {
        display: flex;
        gap: 5px;
    }

    .gallery-actions .btn {
        flex: 1;
        padding: 5px;
        font-size: 0.8rem;
    }

    @media (max-width: 1200px) {
        .certificate-designer-pro {
            grid-template-columns: 250px 1fr;
        }
    }

    @media (max-width: 992px) {
        .certificate-designer-pro {
            grid-template-columns: 1fr;
        }
        
        .canvas-wrapper {
            min-height: 400px;
        }
        
        .certificate-canvas-pro {
            width: 100%;
            height: auto;
            aspect-ratio: 4/3;
        }
    }

    @media (max-width: 768px) {
        .canvas-toolbar {
            flex-wrap: wrap;
        }
        
        .zoom-controls {
            width: 100%;
            display: flex;
            justify-content: center;
        }
    }
`;

document.head.appendChild(designerStyles);

// جعل الدوال متاحة عالمياً
window.initCanvas = initCanvas;
window.switchDesignerTab = switchDesignerTab;
window.addTextElement = addTextElement;
window.addShape = addShape;
window.addEmoji = addEmoji;
window.uploadImage = uploadImage;
window.addImageToCanvas = addImageToCanvas;
window.changeBackgroundColor = changeBackgroundColor;
window.uploadBackgroundImage = uploadBackgroundImage;
window.removeBackground = removeBackground;
window.undoAction = undoAction;
window.redoAction = redoAction;
window.zoomIn = zoomIn;
window.zoomOut = zoomOut;
window.fitToScreen = fitToScreen;
window.actualSize = actualSize;
window.deleteSelected = deleteSelected;
window.duplicateSelected = duplicateSelected;
window.lockSelected = lockSelected;
window.moveLayerUp = moveLayerUp;
window.moveLayerDown = moveLayerDown;
window.selectLayer = selectLayer;
window.deleteLayer = deleteLayer;
window.downloadCertificate = downloadCertificate;
window.saveCertificate = saveCertificate;
window.editCertificate = editCertificate;
window.downloadCertificateById = downloadCertificateById;
window.deleteCertificate = deleteCertificate;
window.loadTemplate = loadTemplate;
window.updateSelectedText = updateSelectedText;
window.updateSelectedFont = updateSelectedFont;
window.updateSelectedFontSize = updateSelectedFontSize;
window.updateSelectedColor = updateSelectedColor;
window.updateSelectedBgColor = updateSelectedBgColor;
window.toggleBold = toggleBold;
window.toggleItalic = toggleItalic;
window.alignText = alignText;