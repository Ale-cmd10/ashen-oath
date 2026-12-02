# Annex del TR — Identitat visual i dash aeri

Data: 15/11/2026. Base efectiva: demo amb cinemàtiques, conservada per separat.

L'usuari va identificar una incoherència: les animacions recents del protagonista utilitzaven un disseny diferent dels sprites antics de repòs, carrera i salt. Va preferir conservar el disseny nou. S'han substituït les fulles antigues actives per recursos que segueixen la mateixa armadura, casc i capa de la introducció. El motor ara dibuixa el repòs, moviment, combat, dany i mort amb aquests recursos, sense tornar al protagonista anterior.

S'han fet cinc generacions d'imatge. La primera proposta de locomoció no diferenciava prou carrera i dash: només se n'utilitza el repòs, i s'ha generat una fulla separada per a carrera i salt. Els prompts exactes són a PROMPTS_ART.md. Això mostra que generar una fulla amb el nombre correcte de cel·les no garanteix que les poses corresponguin a l'acció demanada.

El dash aeri té una seqüència pròpia de vuit poses, una durada de 0,22 segons i suspensió temporal de gravetat. La direcció es fixa en activar-lo. Es limita a un ús per salt i es recarrega quan el personatge aterra, evitant encadenar-lo indefinidament. Manté el temps de recuperació de l'esquiva i es reinicia correctament després de morir.

La fulla d'entrada del Warden passa a quatre columnes i dues files. La imatge retornada fa 1774 × 887 píxels: cada cel·la és aproximadament de 444 × 444, no els 512 × 512 sol·licitats al prompt. El dibuix utilitza suavitzat i recorts ajustats. No s'ha declarat una resolució fictícia ni una millora mesurada de qualitat artística.

Han passat 67 comprovacions: 34 generals, 9 d'ampliació i aire, 13 de cinemàtiques i 11 específiques d'identitat i dash. La comprovació d'identitat intercepta drawImage per verificar que s'utilitzen les fulles noves en repòs, carrera, salt, dany, atac, dash aeri i mort. També s'ha completat un duel automatitzat amb vida i curacions normals. Les dades i captures són adjuntes.

La coherència visual s'ha revisat mitjançant captures, però pot haver-hi variacions entre poses generades. No s'ha fet una partida humana completa ni una prova a l'institut. El temps total, cost i nombre de prompts de tota la història del projecte no estan registrats de forma fiable. Aquesta entrega conserva les limitacions experimentals anteriors i no és una garantia de perfecció.
