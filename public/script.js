document.addEventListener('DOMContentLoaded', () => {
    console.log("--- SCRIPT LOADED. ATTEMPTING TO CONNECT WEBSOCKET ---");
    const canvas = document.getElementById('whiteboard');
    const ctx = canvas.getContext('2d');
    const socket = new WebSocket(`ws://${window.location.host}`);

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight - document.querySelector('.toolbar').offsetHeight;
    let isDrawing = false, lastX = 0, lastY = 0, drawColor = 'black', drawWidth = 5;

    function draw(x0, y0, x1, y1, color, width, emit = false) {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.closePath();
        if (emit) {
            const data = { type: 'draw', x0, y0, x1, y1, color, width };
            console.log("--- SENDING DATA:", data);
            socket.send(JSON.stringify(data));
        }
    }

    canvas.addEventListener('mousedown', (e) => { isDrawing = true; [lastX, lastY] = [e.offsetX, e.offsetY]; });
    canvas.addEventListener('mousemove', (e) => {
        if (!isDrawing) return;
        draw(lastX, lastY, e.offsetX, e.offsetY, drawColor, drawWidth, true);
        [lastX, lastY] = [e.offsetX, e.offsetY];
    });
    canvas.addEventListener('mouseup', () => isDrawing = false);
    canvas.addEventListener('mouseout', () => isDrawing = false);

    document.querySelectorAll('.color-swatch').forEach(s => s.addEventListener('click', () => {
        document.querySelector('.color-swatch.active').classList.remove('active');
        s.classList.add('active');
        drawColor = s.dataset.color;
    }));
    document.getElementById('brush-size').addEventListener('change', (e) => drawWidth = e.target.value);
    document.getElementById('clear-btn').addEventListener('click', () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        console.log("--- SENDING CLEAR SIGNAL ---");
        socket.send(JSON.stringify({ type: 'clear' }));
    });

    socket.onopen = () => console.log("--- SUCCESS: WEBSOCKET CONNECTION ESTABLISHED ---");
    socket.onerror = (error) => console.error("--- ERROR: WEBSOCKET FAILED ---", error);
    socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        console.log("--- RECEIVED DATA:", data);
        if (data.type === 'draw') draw(data.x0, data.y0, data.x1, data.y1, data.color, data.width);
        else if (data.type === 'clear') ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
});