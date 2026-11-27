
var chart;
var optionsAlliance = {
    series: [],
    chart: {
        height: 350,
        type: 'bubble',
        toolbar: {
            show: true,
            offsetX: 0,
            offsetY: 0,
            tools: {
                download: true,
                selection: true,
                zoom: true,
                zoomin: false,
                zoomout: false,
                pan: true,
                reset: true | '<img src="/static/icons/reset.png" width="20">',
                customIcons: [{
                    icon: '<img src="./assets/Icons/edit.png" width="20">',
                    index: -4,
                    title: 'tooltip of the icon',
                    class: 'custom-icon',
                    click: function (chart, options, e) {
                        console.log("clicked custom-icon")
                    }
                }]
            },
            export: {
                csv: {
                    filename: undefined,
                    columnDelimiter: ',',
                    headerCategory: 'category',
                    headerValue: 'value',
                    dateFormatter(timestamp) {
                        return new Date(timestamp).toDateString()
                    }
                },
                svg: {
                    filename: undefined,
                },
                png: {
                    filename: undefined,
                }
            },
            autoSelected: 'zoom'
        },
    },
    theme: {
        palette: 'palette5' // upto palette10
    },
    dataLabels: {
        enabled: false,
        style: {
            colors: ['#333']
        },
        offsetX: 18,
    },
    fill: {
        opacity: 0.8
    },
    title: {
        text: 'Alliance Roster'
    },
    xaxis: {
        tickAmount: 12,
        type: 'category',
        labels: {
            formatter: function (value) {
                var val = Math.abs(value)
                if (val >= 1000000) {
                    val = (val / 1000000).toFixed(0) + 'M'
                }
                return val
            }
        }
    },
    yaxis: {
        max: 40,
        min: 15,
        labels: {
            formatter: function (value) {
                return "K" + value;
            }
        }
    },
    legend: {
        onItemClick: {
            toggleDataSeries: true
        },
        onItemHover: {
            highlightDataSeries: true
        },
    },
    tooltip: {
        custom: function ({ series, seriesIndex, dataPointIndex, w }) {
            console.log(w.config.series[seriesIndex])
            var thisSeries = w.config.series[seriesIndex].name;
            var thisRoster = Roster[Object.keys(Roster)[seriesIndex]];
            var thisMember = thisRoster[Object.keys(thisRoster)[dataPointIndex]];

            var val = Math.abs(thisMember.totalPower)
            if (val >= 1000000) {
                val = (val / 1000000).toFixed(0) + 'M'
            }
            return '<div class="bubble_tooltip text-center">' +
                '<span>' + thisMember.name + '</span><br>' +
                '<span>K' + thisMember.keepLevel + '</span><br>' +
                '<span>' + val + '</span>' +
                '</div>'
        }
    }
};

function initializeAllianceScreen() {
    updateSetsSelect();
    updateList();

    if (!allianceScreenInitiliazed) {
        document.querySelector("#allianceSheetContent").innerHTML = "";
        chart = new ApexCharts(document.querySelector("#allianceSheetContent"), optionsAlliance);

        chart.render().then(() => {
            console.log("after");
            var ger = document.getElementsByClassName('apexcharts-zoomin-icon');
        });
        allianceScreenInitiliazed = true;
        timezoneSelect();
        var importField = document.getElementById('importRosterFile');
        importField.addEventListener('change', (event) => {
            const selectedFile = event.target.files[0];
            importRoster(selectedFile);
        });

        var importField2 = document.getElementById('importNewRosterFile');
        importField2.addEventListener('change', (event) => {
            const selectedFile = event.target.files[0];
            importRoster(selectedFile);
        });
    }
    document.getElementById('multiModeSelect').value = multiMode;
    updateChart();

}
var allianceScreenInitiliazed = false;
function updateChart() {
    var thisSeries = [];
    if (multiMode) {
        for (var key in Roster) {
            var thisSet = Roster[key];
            var theseBubbles = {
                name: key,
                data: []
            };
            for (var keyInner in thisSet) {
                theseBubbles.data.push(thisSet[keyInner].toSeries());
            }
            thisSeries.push(theseBubbles);
        }
        optionsAlliance.series = thisSeries;
        optionsAlliance.title.text = "All Data Sets";
    } else {
        var thisRoster = Roster[selectedSet];
        optionsAlliance.series = [];
        for (var key in thisRoster) {
            var thisMember = thisRoster[key];
            optionsAlliance.series.push(thisMember.toBubble());
        }
        optionsAlliance.title.text = selectedSet + " Set";
    }
    chart.updateOptions(optionsAlliance);
}
function updateList() {
    var rosterHolder = document.getElementById('rosterList');
    rosterHolder.innerHTML = "<h6 class='text-center mx-0 px-0'>" + selectedSet + " roster list</h6>";
    
    for (var key in Roster[selectedSet]) {
        var thisMember = Roster[selectedSet][key];

        var row = document.createElement('div');
        row.classList = "row rosterListRow me-0";
        var firstCol = document.createElement('div');
        firstCol.classList = "col";
        firstCol.innerHTML = thisMember.name + " " + thisMember.keepLevel
        var edit = document.createElement('button');
        edit.classList = "col-auto";
        edit.setAttribute('data-id', key);
        edit.innerHTML = "Edit"
        edit.onclick = (e) => {
            var id = e.target.dataset.id;
            var thisMember = Roster[selectedSet][id];
            thisMember.fillInInputs();
        }
        var secondCol = document.createElement('button');
        secondCol.classList = "col-auto deleteBtn";
        secondCol.setAttribute('data-id', key);
        secondCol.innerHTML = "X"
        secondCol.onclick = (e) => {
            var id = e.target.dataset.id;
            delete Roster[selectedSet][id];
            initializeAllianceScreen();
        }
        row.appendChild(firstCol);
        row.appendChild(edit);
        row.appendChild(secondCol);
        rosterHolder.appendChild(row);
    }
}
function updateSetsSelect() {
    var sel = document.getElementById('setsSelect');
    sel.innerHTML = "";
    for (var key in Roster) {
        var opt = document.createElement('option');
        opt.value = key;
        opt.innerText = key;
        sel.appendChild(opt);
    }
    sel.value = selectedSet;
}
function updateSelectedSet(sel) {
    selectedSet = sel.value;
    initializeAllianceScreen();
}
var multiMode = false;
var selectedSet = "Default";
class AllianceMember {
    name = "parrot6";
    rank = MemberRole["Alliance Leader"];
    armies = [];
    totalPower = 70000000;
    keepLevel = 25;
    timezone = -5;
    constructor(name, rank = MemberRole["Alliance Member"], keepLevel, totalPower, armies, timezone) {
        this.name = name;
        this.rank = rank;
        this.keepLevel = keepLevel;
        this.totalPower = totalPower;
        this.armies = armies;
        this.timezone = timezone;
    }
    toBubble() {
        return {
            name: this.name,
            data: [[this.totalPower, this.keepLevel, this.totalPower]]
        }
    }
    toSeries() {
        return [this.totalPower, this.keepLevel, this.totalPower];
    }
    toCsv() {
        var del = ",";
        return this.name + del + this.rank + del + this.keepLevel + del + this.totalPower + del + this.armies.join(';') + del + _this.timezone;
    }
    pullFromInputs() {
        document.getElementById('memberName').value = thisMember.name;
        document.getElementById('memberKeep').value = thisMember.keepLevel;
        document.getElementById('memberPower').value = thisMember.totalPower;
        document.getElementById('memberRole').value = thisMember.rank;
        document.getElementById('timezonePicker').value = thisMember.timezone;
    }
    fillInInputs() {
        document.getElementById('memberName').value = this.name;
        document.getElementById('memberKeep').value = this.keepLevel;
        document.getElementById('memberPower').value = this.totalPower;
        document.getElementById('memberRole').value = this.rank;
        document.getElementById('timezonePicker').value = this.timezone;
    }
}

const MemberRole = {
    "Alliance Leader": "Alliance Leader",
    "Temple Keeper": "Temple Keeper",
    "Alliance Manager": "Alliance Manager",
    "Alliance Member": "Alliance Member"
}

var Roster = {
    "Default": {
        "parrot6": new AllianceMember("parrot6", MemberRole["Alliance Leader"], 25, 70000000, [15000000, 1370000], -5),
        "cohnar": new AllianceMember("cohnar", MemberRole["Alliance Member"], 30, 100000000, [15000000, 1370000], -5),
        "jove": new AllianceMember("jove", MemberRole["Alliance Leader"], 25, 46000000, [15000000, 1370000], -5),
        "venus": new AllianceMember("venus", MemberRole["Alliance Leader"], 31, 140000000, [15000000, 1370000], -5),
        "harack": new AllianceMember("harack", MemberRole["Alliance Leader"], 24, 35000000, [15000000, 1370000], -5),
    },
    "2": {
        "parrot6": new AllianceMember("parrot6", MemberRole["Alliance Leader"], 25, 55000000, [15000000, 1370000], -5),
        "cohnar": new AllianceMember("cohnar", MemberRole["Alliance Member"], 30, 120000000, [15000000, 1370000], -5),
    }
};

function addMember() {
    var name = document.getElementById('memberName').value;
    var keep = parseInt(document.getElementById('memberKeep').value);
    var power = parseInt(document.getElementById('memberPower').value);
    var role = document.getElementById('memberRole').value;
    var timezone = document.getElementById('timezonePicker').value;
    Roster[selectedSet][name] = new AllianceMember(name, role, keep, power, [], timezone);
    initializeAllianceScreen();
}

function updateMultiMode(sel) {
    multiMode = sel.value == 'true';
    initializeAllianceScreen();
}
function importNewRoster(file) {
    const reader = new FileReader();

    reader.onload = (event) => {
        Roster[file.name] = {};
        const fileContents = event.target.result;
        var fileContentArray = event.target.result.split(/\r\n|\n/);
        var colHeaders = fileContentArray[0].split(',');
        for (var i = 1; i < fileContentArray.length - 1; i++) {
            var thisRow = fileContentArray[i].split(',');
            if (thisRow.length < 2) continue;
            var armies = thisRow[4].split(';');
            var theseArmies = [];
            armies.forEach(element => {
                theseArmies.push(parseInt(element));
            });
            Roster[file.name][thisRow[0]] = new AllianceMember(thisRow[0], thisRow[1], parseInt(thisRow[2]), parseInt(thisRow[3]), theseArmies, parseInt(thisRow[5]))
        }
        initializeAllianceScreen();
    };

    reader.readAsText(file);
}
function importRoster(file) {
    const reader = new FileReader();

    reader.onload = (event) => {
        const fileContents = event.target.result;
        var selected = (selectedSet == "" || !selectedSet) ? file.name : selectedSet;
        Roster[selected] = {};
        var fileContentArray = event.target.result.split(/\r\n|\n/);
        var colHeaders = fileContentArray[0].split(',');
        for (var i = 1; i < fileContentArray.length - 1; i++) {
            var thisRow = fileContentArray[i].split(',');
            if (thisRow.length < 2) continue;
            var armies = thisRow[4].split(';');
            var theseArmies = [];
            armies.forEach(element => {
                theseArmies.push(parseInt(element));
            });
            Roster[selected][thisRow[0]] = new AllianceMember(thisRow[0], thisRow[1], parseInt(thisRow[2]), parseInt(thisRow[3]), theseArmies, parseInt(thisRow[5]))
        }
        initializeAllianceScreen();
    };

    reader.readAsText(file);
}
function exportRoster() {
    var stringSoFar = "name, rank, keep, power, armies, timezone \n";
    var selectedRoster = Roster[selectedSet];
    for (var key in selectedRoster) {
        var thisMember = selectedRoster[key];
        stringSoFar += thisMember.toCsv() + "\n";
    }

    // Creating a Blob for having a csv file format  
    // and passing the data with type 
    const blob = new Blob([stringSoFar], { type: 'text/csv' });

    // Creating an object for downloading url 
    const url = window.URL.createObjectURL(blob)

    // Creating an anchor(a) tag of HTML 
    const a = document.createElement('a')

    // Passing the blob downloading url  
    a.setAttribute('href', url)

    // Setting the anchor tag attribute for downloading 
    // and passing the download file name 
    a.setAttribute('download', 'download.csv');

    // Performing a download with click 
    a.click()
}
function timezoneSelect() {
    var select = document.getElementById("timezonePicker");

    for (var i = 0; i < tzInts.length; i++) {
        var tz = tzInts[i],
            option = document.createElement("option");

        option.value = tz.value
        option.appendChild(document.createTextNode(tz.label))
        select.appendChild(option)
    }
}
var tzInts = [
    { "label": "(GMT-12:00) International Date Line West", "value": "-12" },
    { "label": "(GMT-11:00) Midway Island, Samoa", "value": "-11" },
    { "label": "(GMT-10:00) Hawaii", "value": "-10" },
    { "label": "(GMT-09:00) Alaska", "value": "-9" },
    { "label": "(GMT-08:00) Pacific Time (US & Canada)", "value": "-8" },
    { "label": "(GMT-08:00) Tijuana, Baja California", "value": "-8" },
    { "label": "(GMT-07:00) Arizona", "value": "-7" },
    { "label": "(GMT-07:00) Chihuahua, La Paz, Mazatlan", "value": "-7" },
    { "label": "(GMT-07:00) Mountain Time (US & Canada)", "value": "-7" },
    { "label": "(GMT-06:00) Central America", "value": "-6" },
    { "label": "(GMT-06:00) Central Time (US & Canada)", "value": "-6" },
    { "label": "(GMT-05:00) Bogota, Lima, Quito, Rio Branco", "value": "-5" },
    { "label": "(GMT-05:00) Eastern Time (US & Canada)", "value": "-5" },
    { "label": "(GMT-05:00) Indiana (East)", "value": "-5" },
    { "label": "(GMT-04:00) Atlantic Time (Canada)", "value": "-4" },
    { "label": "(GMT-04:00) Caracas, La Paz", "value": "-4" },
    { "label": "(GMT-04:00) Manaus", "value": "-4" },
    { "label": "(GMT-04:00) Santiago", "value": "-4" },
    { "label": "(GMT-03:30) Newfoundland", "value": "-3.5" },
    { "label": "(GMT-03:00) Brasilia", "value": "-3" },
    { "label": "(GMT-03:00) Buenos Aires, Georgetown", "value": "-3" },
    { "label": "(GMT-03:00) Greenland", "value": "-3" },
    { "label": "(GMT-03:00) Montevideo", "value": "-3" },
    { "label": "(GMT-02:00) Mid-Atlantic", "value": "-2" },
    { "label": "(GMT-01:00) Cape Verde Is.", "value": "-1" },
    { "label": "(GMT-01:00) Azores", "value": "-1" },
    { "label": "(GMT+00:00) Casablanca, Monrovia, Reykjavik", "value": "0" },
    { "label": "(GMT+00:00) Greenwich Mean Time: London", "value": "0" },
    { "label": "(GMT+01:00) Amsterdam, Berlin, Bern, Rome, Stockholm", "value": "1" },
    { "label": "(GMT+01:00) Belgrade, Bratislava, Budapest, Ljubljana", "value": "1" },
    { "label": "(GMT+01:00) Brussels, Copenhagen, Madrid, Paris", "value": "1" },
    { "label": "(GMT+01:00) Sarajevo, Skopje, Warsaw, Zagreb", "value": "1" },
    { "label": "(GMT+01:00) West Central Africa", "value": "1" },
    { "label": "(GMT+02:00) Amman", "value": "2" },
    { "label": "(GMT+02:00) Athens, Bucharest, Istanbul", "value": "2" },
    { "label": "(GMT+02:00) Beirut", "value": "2" },
    { "label": "(GMT+02:00) Cairo", "value": "2" },
    { "label": "(GMT+02:00) Harare, Pretoria", "value": "2" },
    { "label": "(GMT+02:00) Helsinki, Kyiv, Riga, Sofia, Tallinn, Vilnius", "value": "2" },
    { "label": "(GMT+02:00) Jerusalem", "value": "2" },
    { "label": "(GMT+02:00) Minsk", "value": "2" },
    { "label": "(GMT+02:00) Windhoek", "value": "2" },
    { "label": "(GMT+03:00) Kuwait, Riyadh, Baghdad", "value": "3" },
    { "label": "(GMT+03:00) Moscow, St. Petersburg, Volgograd", "value": "3" },
    { "label": "(GMT+03:00) Nairobi", "value": "3" },
    { "label": "(GMT+03:00) Tbilisi", "value": "3" },
    { "label": "(GMT+03:30) Tehran", "value": "3.5" },
    { "label": "(GMT+04:00) Abu Dhabi, Muscat", "value": "4" },
    { "label": "(GMT+04:00) Baku", "value": "4" },
    { "label": "(GMT+04:00) Yerevan", "value": "4" },
    { "label": "(GMT+04:30) Kabul", "value": "4.5" },
    { "label": "(GMT+05:00) Yekaterinburg", "value": "5" },
    { "label": "(GMT+05:00) Islamabad, Karachi, Tashkent", "value": "5" },
    { "label": "(GMT+05:30) Sri Jayawardenapura", "value": "5.5" },
    { "label": "(GMT+05:30) Chennai, Kolkata, Mumbai, New Delhi", "value": "5.5" },
    { "label": "(GMT+05:45) Kathmandu", "value": "5.75" },
    { "label": "(GMT+06:00) Almaty, Novosibirsk", "value": "6" }, { "label": "(GMT+06:00) Astana, Dhaka", "value": "6" },
    { "label": "(GMT+06:30) Yangon (Rangoon)", "value": "6.5" },
    { "label": "(GMT+07:00) Bangkok, Hanoi, Jakarta", "value": "7" },
    { "label": "(GMT+07:00) Krasnoyarsk", "value": "7" },
    { "label": "(GMT+08:00) Beijing, Chongqing, Hong Kong, Urumqi", "value": "8" },
    { "label": "(GMT+08:00) Kuala Lumpur, Singapore", "value": "8" },
    { "label": "(GMT+08:00) Irkutsk, Ulaan Bataar", "value": "8" },
    { "label": "(GMT+08:00) Perth", "value": "8" },
    { "label": "(GMT+08:00) Taipei", "value": "8" },
    { "label": "(GMT+09:00) Osaka, Sapporo, Tokyo", "value": "9" },
    { "label": "(GMT+09:00) Seoul", "value": "9" },
    { "label": "(GMT+09:00) Yakutsk", "value": "9" },
    { "label": "(GMT+09:30) Adelaide", "value": "9.5" },
    { "label": "(GMT+09:30) Darwin", "value": "9.5" },
    { "label": "(GMT+10:00) Brisbane", "value": "10" },
    { "label": "(GMT+10:00) Canberra, Melbourne, Sydney", "value": "10" },
    { "label": "(GMT+10:00) Hobart", "value": "10" },
    { "label": "(GMT+10:00) Guam, Port Moresby", "value": "10" },
    { "label": "(GMT+10:00) Vladivostok", "value": "10" },
    { "label": "(GMT+11:00) Magadan, Solomon Is., New Caledonia", "value": "11" },
    { "label": "(GMT+12:00) Auckland, Wellington", "value": "12" },
    { "label": "(GMT+12:00) Fiji, Kamchatka, Marshall Is.", "value": "12" },
    { "label": "(GMT+13:00) Nuku'alofa", "value": "13" }
]
function deleteRoster(hardDelete = false) {
    if(hardDelete == true){
        delete Roster[selectedSet];
        selectedSet = Object.keys(Roster)[0] ?? "";
    } else {
        Roster[selectedSet] = {};
    }
    initializeAllianceScreen();
}
