const form = document.getElementById('search-form');
const input = document.getElementById('reference-input');
const randomBtn = document.getElementById('random-btn');
const statusBar = document.getElementById('status-bar');

const resultCard = document.getElementById('result-card');
const resultTitle = document.getElementById('result-reference');
const resultText = document.getElementById('result-verses');
const saveBtn = document.getElementById('save-fav-btn');

const favList = document.getElementById('favorites-list');
const historyList = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('clear-history-btn');


let aktualniVers = null;
let oblibene = JSON.parse(localStorage.getItem('bibleFavorites')) || [];
let historie = JSON.parse(localStorage.getItem('bibleHistory')) || [];

// seznam nahodnych versu
const nahodneVerse = [
    'Genesis 1:1', 'Žalmy 23:1', 'Přísloví 3:5-6', 'Matouš 5:9',
    'Matouš 7:7', 'Jan 1:1', 'Jan 3:16', 'Římanům 8:28', '1. Korintským 13:4'
];


// stazeni verse z API
async function najdiVers(odkaz) {
    // oprava zalm na zalmy
    let upravenyOdkaz = odkaz.trim();
    if (upravenyOdkaz.toLowerCase().startsWith('žalm ')) {
        upravenyOdkaz = 'Žalmy ' + upravenyOdkaz.slice(5);
    }

    // zobrazi modrou listu ze se data vyhledavaj
    statusBar.className = 'alert alert-info shadow';
    statusBar.textContent = 'Načítám text z API...';
    statusBar.classList.remove('d-none');


    const url = 'https://bible-api.com/' + encodeURIComponent(upravenyOdkaz) + '?translation=bkr';

    try {
        // odeslani pozadavku a převedeni odpovedi z JSONu
        const odpoved = await fetch(url);
        if (!odpoved.ok) {
            throw new Error('Verš nebyl nalezen. Zkus např. Jan 3:16 nebo Žalm 23.');
        }
        const data = await odpoved.json();

        // ulozeni stazeneho verse a skryti nacitaci listy
        aktualniVers = data;
        statusBar.classList.add('d-none');

        // vypise nadpis a text verse na stranku
        resultCard.classList.remove('d-none');
        resultTitle.textContent = data.reference;
        resultText.textContent = data.text;

        // prida do historie a zkontroluje hvezdicku oblibenych
        ulozDoHistorie(data.reference);
        aktualizujTlacitkoOblibene();

    } catch (chyba) {
        // kdyz nastane chyba (preklep), ukaze cervenou hlasku
        statusBar.className = 'alert alert-danger shadow';
        statusBar.textContent = chyba.message;
        resultCard.classList.add('d-none');
    }
}


// oblibene verse (ukladáni do pameti prohlizece localStorage)
function prepniOblibene() {
    if (!aktualniVers) return;

    // zjisti, jestli uz vers v oblibenych je
    const index = oblibene.findIndex(polozka => polozka.reference === aktualniVers.reference);

    if (index > -1) {
        oblibene.splice(index, 1); // pokud jo, smaze ho
    } else {
        oblibene.push({            // pokud ne, pridame ho
            reference: aktualniVers.reference,
            text: aktualniVers.text
        });
    }

    // ulozi aktualizovany seznam do prohlizece a prekresli
    localStorage.setItem('bibleFavorites', JSON.stringify(oblibene));
    aktualizujTlacitkoOblibene();
    vykresliOblibene();
}

function aktualizujTlacitkoOblibene() {
    const jeOblibeny = oblibene.some(polozka => polozka.reference === aktualniVers.reference);
    if (jeOblibeny) {
        saveBtn.className = 'btn btn-warning fw-semibold';
        saveBtn.textContent = '★ Uloženo v oblíbených';
    } else {
        saveBtn.className = 'btn btn-outline-warning text-dark fw-semibold';
        saveBtn.textContent = '☆ Uložit do oblíbených';
    }
}

function vykresliOblibene() {
    if (oblibene.length === 0) {
        favList.innerHTML = '<p class="text-muted fst-italic mb-0">Zatím nemáš žádné oblíbené verše.</p>';
        return;
    }

    favList.innerHTML = '';
    for (let i = 0; i < oblibene.length; i++) {
        const polozka = oblibene[i];
        favList.innerHTML += `
            <div class="list-group-item bg-transparent px-0 d-flex justify-content-between align-items-start gap-3">
                <div>
                    <div class="fw-bold text-primary" style="cursor: pointer;" onclick="najdiVers('${polozka.reference}')">
                        ${polozka.reference}
                    </div>
                    <small class="text-muted">${polozka.text}</small>
                </div>
                <button class="btn btn-sm btn-outline-danger" onclick="smazOblibene(${i})">Smazat</button>
            </div>
        `;
    }
}

function smazOblibene(index) {
    oblibene.splice(index, 1);
    localStorage.setItem('bibleFavorites', JSON.stringify(oblibene));
    vykresliOblibene();
    if (aktualniVers) aktualizujTlacitkoOblibene();
}


// historie hledani (ukladáni do pameti prohlizece localStorage)
function ulozDoHistorie(odkaz) {
    if (!historie.includes(odkaz)) {
        historie.unshift(odkaz); // Přidá na začátek seznamu
        if (historie.length > 8) historie.pop(); // Nechá max 8 posledních
        localStorage.setItem('bibleHistory', JSON.stringify(historie));
        vykresliHistorii();
    }
}

function vykresliHistorii() {
    if (historie.length === 0) {
        historyList.innerHTML = '<p class="text-muted fst-italic mb-0">Historie je prázdná.</p>';
        return;
    }

    historyList.innerHTML = '';
    for (let i = 0; i < historie.length; i++) {
        historyList.innerHTML += `
            <button class="btn btn-sm btn-light border" onclick="najdiVers('${historie[i]}')">
                ${historie[i]}
            </button>
        `;
    }
}


// co se stane po kliknuti na tlacitka
form.addEventListener('submit', function(e) {
    e.preventDefault(); // zabrani znovunacteni cele stranky
    najdiVers(input.value);
});

randomBtn.addEventListener('click', function() {
    const nahodnyIndex = Math.floor(Math.random() * nahodneVerse.length);
    const vybranyVers = nahodneVerse[nahodnyIndex];
    input.value = vybranyVers;
    najdiVers(vybranyVers);
});

saveBtn.addEventListener('click', prepniOblibene);

clearHistoryBtn.addEventListener('click', function() {
    historie = [];
    localStorage.removeItem('bibleHistory');
    vykresliHistorii();
});

// tlacitka rychleho vyberu pod vyhledavanim
document.querySelectorAll('.quick-btn').forEach(function(tlacitko) {
    tlacitko.addEventListener('click', function() {
        const odkaz = tlacitko.getAttribute('data-ref');
        input.value = odkaz;
        najdiVers(odkaz);
    });
});


vykresliOblibene();
vykresliHistorii();
najdiVers('Jan 3:16');
