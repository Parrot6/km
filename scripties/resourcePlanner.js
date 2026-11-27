function initializeResourcePlannerScreen(){

}

// Wait for OpenCV and Tesseract to be loaded
function loadDependencies() {
    return new Promise((resolve) => {
        console.log('Checking dependencies...');
        if (typeof cv !== 'undefined' && typeof Tesseract !== 'undefined') {
            console.log('Dependencies loaded successfully.');
            resolve();
        } else {
            console.log('Dependencies not yet loaded, retrying...');
            setTimeout(loadDependencies, 100); // Poll until loaded
        }
    });
}

loadDependencies().then(() => {
    const imgElement = document.getElementById('resourceImageSrc');
    const canvas = document.getElementById('resourcePlannerCanvasOutput');
    const ctx = canvas.getContext('2d');
    const resultDisplay = document.getElementById('resultDisplay');
    let results = [];

    console.log('Setting up event listener...');
    document.getElementById('resourceFileInput').addEventListener('change', function(e) {
        console.log('File input changed, processing file...');
        const file = e.target.files[0];
        if (file) {
            console.log('File selected:', file.name);
            const reader = new FileReader();
            reader.onload = function(event) {
                console.log('File read as data URL, setting image source...');
                imgElement.src = event.target.result;
                imgElement.onload = function() {
                    console.log('Image loaded, dimensions:', imgElement.width, 'x', imgElement.height);
                    canvas.width = imgElement.width;
                    canvas.height = imgElement.height;
                    ctx.drawImage(imgElement, 0, 0);
                    console.log('Image drawn to canvas, starting processing...');
                    processImage();
                };
                imgElement.onerror = function() {
                    console.error('Error loading image.');
                };
            };
            reader.onerror = function() {
                console.error('Error reading file.');
            };
            reader.readAsDataURL(file);
        } else {
            console.log('No file selected.');
        }
    });

    function processImage() {
        console.log('Processing image with OpenCV...');
        let src = cv.imread('resourcePlannerCanvasOutput');
        let gray = new cv.Mat();
        let thresh = new cv.Mat();

        cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
        cv.adaptiveThreshold(gray, thresh, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY_INV, 11, 2);

        let kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(3, 3));
        cv.dilate(thresh, thresh, kernel);

        let contours = new cv.MatVector();
        let hierarchy = new cv.Mat();
        cv.findContours(thresh, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

        for (let i = 0; i < contours.size(); i++) {
            let rect = cv.boundingRect(contours.get(i));
            if (rect.width > 20 && rect.height > 10 && rect.width < 100) {
                let roi = src.roi(rect);
                let roiCanvas = document.createElement('canvas');
                roiCanvas.width = rect.width;
                roiCanvas.height = rect.height;
                cv.imshow(roiCanvas, roi);

                Tesseract.recognize(roiCanvas.toDataURL(), 'eng', {
                    tessedit_char_whitelist: '0123456789.k',
                    tessedit_pageseg_mode: 7,
                }).then(result => {
                    let text = result.data.text.trim().replace(/\s+/g, '');
                    if (text && !isNaN(parseFloat(text.replace('k', '000')))) {
                        results.push({ text, x: rect.x, y: rect.y });
                        console.log(`Extracted number: ${text} at x:${rect.x}, y:${rect.y}`);
                        drawText(text, rect.x, rect.y);
                    } else {
                        console.log(`Skipped non-number text: ${text} at x:${rect.x}, y:${rect.y}`);
                    }
                    displayResults();
                }).catch(err => {
                    console.error('Tesseract error:', err);
                });

                roi.delete();
            }
        }

        src.delete(); gray.delete(); thresh.delete(); kernel.delete(); contours.delete(); hierarchy.delete();
    }

    function drawText(text, x, y) {
        ctx.font = '20px Arial';
        ctx.fillStyle = 'cyan';
        ctx.shadowColor = 'cyan';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;

        ctx.fillText(text, x, y + 20);

        ctx.shadowBlur = 0;
    }

    function displayResults() {
        results.sort((a, b) => a.y - b.y || a.x - b.x);
        let displayText = results.map(r => r.text).join(' ');
        resultDisplay.textContent = displayText;
    }
}).catch(err => {
    console.error('Dependency loading failed:', err);
});