const $ = id => document.getElementById(id);
const generateBtn = $('generateBtn'), analyzeBtn = $('analyzeBtn'), errorMessage = $('errorMessage');
const showError = msg => { errorMessage.textContent = msg; errorMessage.style.display = 'block'; };
const clearError = () => { errorMessage.textContent = ''; errorMessage.style.display = 'none'; };
const prioritySort = (a,b) => a.priority-b.priority || a.arrival-b.arrival || a.order-b.order;

generateBtn.addEventListener('click', () => {
  clearError();
  const n = Number($('processCount').value), box = $('processInputs');
  box.innerHTML = ''; $('results').style.display = 'none'; $('readyQueueInfo').style.display = 'none';
  if (!Number.isInteger(n) || n <= 0) { showError('Number of processes must be greater than zero.'); analyzeBtn.style.display='none'; return; }
  for (let i=1; i<=n; i++) box.innerHTML += `
    <div class="process-row">
      <div class="process-id">P${i}</div>
      <div><label>Arrival Time</label><input type="number" id="arrival${i}" min="0" placeholder="0"></div>
      <div><label>Burst Time</label><input type="number" id="burst${i}" min="1" placeholder="1"></div>
      <div><label>Priority</label><input type="number" id="priority${i}" min="0" placeholder="1"></div>
    </div>`;
  analyzeBtn.style.display = 'block';
});

function readProcesses(n) {
  const list=[];
  for (let i=1; i<=n; i++) {
    const a=$(`arrival${i}`), b=$(`burst${i}`), p=$(`priority${i}`);
    if (!a.value || !b.value || !p.value) { showError('Please complete all process information.'); return null; }
    const arrival=Number(a.value), burst=Number(b.value), priority=Number(p.value);
    if (!Number.isInteger(arrival) || arrival<0) { showError('Arrival Time must be zero or a positive whole number.'); return null; }
    if (!Number.isInteger(burst) || burst<=0) { showError('Burst Time must be greater than zero.'); return null; }
    if (!Number.isInteger(priority) || priority<0) { showError('Priority must be a valid non-negative whole number.'); return null; }
    list.push({id:`P${i}`, arrival, burst, priority, order:i, completed:false, start:null, end:null, waiting:0, turnaround:0});
  }
  return list;
}

function schedule(processes) {
  let time=0, done=0, totalWaiting=0, totalTurnaround=0, gantt=[];
  while (done < processes.length) {
    const ready=processes.filter(p => !p.completed && p.arrival<=time).sort(prioritySort);
    if (!ready.length) {
      const next=Math.min(...processes.filter(p=>!p.completed).map(p=>p.arrival));
      if (time<next) gantt.push({id:'IDLE',start:time,end:next,idle:true});
      time=next; continue;
    }
    const p=ready[0];
    p.start=time; p.waiting=p.start-p.arrival; p.end=p.start+p.burst; p.turnaround=p.end-p.arrival; p.completed=true;
    gantt.push({id:p.id,start:p.start,end:p.end,idle:false});
    totalWaiting+=p.waiting; totalTurnaround+=p.turnaround; time=p.end; done++;
  }
  return {gantt,totalWaiting,totalTurnaround};
}

function showTable(processes) {
  $('resultsTable').innerHTML=[...processes].sort((a,b)=>a.order-b.order).map(p=>`
    <tr><td><span class="process-table-id">${p.id}</span></td><td>${p.arrival}</td><td>${p.burst}</td>
    <td><span class="priority-badge">${p.priority}</span></td><td>${p.waiting}</td><td>${p.turnaround}</td></tr>`).join('');
}

function showGantt(gantt, processes) {
  const chart=$('ganttChart'); chart.innerHTML='';
  gantt.forEach(block => {
    const el=document.createElement('div');
    el.className=`ganttBlock${block.idle?' idleBlock':''}`;
    el.innerHTML=`<span class="gantt-name">${block.id}</span><span class="time-start">${block.start}</span><span class="time-end">${block.end}</span>`;
    el.addEventListener('mouseenter', () => {
      const ready=processes.filter(p=>p.arrival<=block.start && p.end>block.start && p.id!==block.id).sort(prioritySort);
      $('hoverTime').textContent=block.start; $('cpuProcess').textContent=block.id;
      $('startTime').textContent=block.start; $('endTime').textContent=block.end;
      $('readyQueue').textContent=ready.length ? ready.map(p=>`${p.id} (Priority ${p.priority})`).join(', ') : 'Empty';
      $('readyQueueInfo').style.display='block';
    });
    chart.appendChild(el);
  });
}

analyzeBtn.addEventListener('click', () => {
  clearError();
  const n=Number($('processCount').value), processes=readProcesses(n);
  if (!processes) return;
  const {gantt,totalWaiting,totalTurnaround}=schedule(processes);
  showTable(processes); showGantt(gantt,processes);
  $('averageWaiting').textContent=(totalWaiting/n).toFixed(2);
  $('averageTurnaround').textContent=(totalTurnaround/n).toFixed(2);
  $('results').style.display='block'; $('readyQueueInfo').style.display='none';
  $('results').scrollIntoView({behavior:'smooth',block:'start'});
});
