(function() {
	// Initialize Morris charts only after Angular has rendered the components
	function initializeMorrisCharts() {
	  /* Morris Area Chart */
	  if (document.getElementById('morrisArea')) {
		window.mA = Morris.Area({
		  element: 'morrisArea',
		  data: [
			{ y: '2013', a: 60 },
			{ y: '2014', a: 100 },
			{ y: '2015', a: 240 },
			{ y: '2016', a: 120 },
			{ y: '2017', a: 80 },
			{ y: '2018', a: 100 },
			{ y: '2019', a: 300 },
		  ],
		  xkey: 'y',
		  ykeys: ['a'],
		  labels: ['Revenue'],
		  lineColors: ['#1b5a90'],
		  lineWidth: 2,
		  fillOpacity: 0.5,
		  gridTextSize: 10,
		  hideHover: 'auto',
		  resize: true,
		  redraw: true
		});
	  }
  
	  /* Morris Line Chart */
	  if (document.getElementById('morrisLine')) {
		window.mL = Morris.Line({
		  element: 'morrisLine',
		  data: [
			{ y: '2015', a: 100, b: 30 },
			{ y: '2016', a: 20, b: 60 },
			{ y: '2017', a: 90, b: 120 },
			{ y: '2018', a: 50, b: 80 },
			{ y: '2019', a: 120, b: 150 },
		  ],
		  xkey: 'y',
		  ykeys: ['a', 'b'],
		  labels: ['Doctors', 'Patients'],
		  lineColors: ['#1b5a90', '#ff9d00'],
		  lineWidth: 1,
		  gridTextSize: 10,
		  hideHover: 'auto',
		  resize: true,
		  redraw: true
		});
	  }
	}
  
	// Try to initialize when DOM is ready
	document.addEventListener('DOMContentLoaded', function() {
	  // First attempt after short delay
	  setTimeout(initializeMorrisCharts, 500);
	});
  
	// For Angular applications, also try after window load
	window.addEventListener('load', function() {
	  // Second attempt with longer delay for Angular
	  setTimeout(initializeMorrisCharts, 1000);
	});
  
	// Handle window resizing
	window.addEventListener('resize', function() {
	  if (window.mA) window.mA.redraw();
	  if (window.mL) window.mL.redraw();
	});
  
	// Optional: Export initialization function for manual calling from Angular
	window.initMorrisCharts = initializeMorrisCharts;
  })();