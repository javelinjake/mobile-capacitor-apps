// Generates people.json, questions.json, matchdays.json for Undisclosed Fee: Rugby.
// Men's rugby union, 1987 onwards. Every answer list was checked against the pages in its `sources` on 5 December
// 2026 (docs/products/undisclosed-fee/HANDOVER.md lists which questions rest on a table that moves, and which on memory).
const fs = require('node:fs')
const path = require('node:path')
const process = require('node:process')

const OUT = process.argv[2]

function slug(s) {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

// "Name|fame|kind(p/c)|alias;alias|idOverride"
// One person per name: where two players share one (Jonathan Davies, Richard Hill, Adam Jones) only the one a
// question needs is here, so a suggestion never shows the same name twice.
const RAW = `
Jonny Wilkinson|99|p|Wilko;Wilkinson
Martin Johnson|96|p|Johnno
Jason Robinson|92|p|Billy Whizz
Lawrence Dallaglio|93|p|Dallaglio
Matt Dawson|88|p|Dawson
Will Greenwood|86|p|Greenwood
Mike Tindall|88|p|Tindall
Ben Cohen|80|p|
Josh Lewsey|78|p|Lewsey
Phil Vickery|80|p|Vickery;Raging Bull
Richard Hill|80|p|
Neil Back|80|p|Backy
Steve Thompson|76|p|
Ben Kay|72|p|
Trevor Woodman|62|p|Woodman
Jason Leonard|88|p|Leonard;The Fun Bus
Lewis Moody|82|p|Moody;Mad Dog
Mike Catt|80|p|Catt
Iain Balshaw|66|p|Balshaw
Martin Corry|72|p|Corry
Kyran Bracken|72|p|Bracken
Dorian West|55|p|
Danny Grewcock|64|p|Grewcock
Joe Worsley|64|p|Worsley
Julian White|58|p|
Simon Shaw|70|p|
Mark Regan|60|p|Ronnie Regan
Andy Gomarsall|62|p|Gomarsall
Paul Grayson|66|p|Grayson
Dan Luger|64|p|Luger
Stuart Abbott|48|p|
Austin Healey|80|p|Healey
Jeremy Guscott|88|p|Guscott
Will Carling|90|p|Carling
Rory Underwood|86|p|
Tony Underwood|66|p|
Rob Andrew|82|p|
Brian Moore|82|p|Pitbull
Dean Richards|80|c|Deano
Wade Dooley|64|p|Dooley
Peter Winterbottom|66|p|Winterbottom
Mick Skinner|58|p|
Jeff Probyn|56|p|Probyn
Paul Ackford|58|p|Ackford
Mike Teague|58|p|Teague
Simon Halliday|52|p|
Jon Webb|54|p|
Tim Rodber|68|p|Rodber
Ben Clarke|66|p|
Victor Ubogu|58|p|Ubogu
Phil de Glanville|60|p|De Glanville
Tim Stimpson|58|p|Stimpson
Jon Sleightholme|48|p|Sleightholme
Graham Rowntree|64|p|Rowntree
Darren Garforth|50|p|Garforth
Richard Cockerill|68|c|Cockerill
Neil Jenkins|86|p|
Ieuan Evans|82|p|
Scott Gibbs|82|p|Gibbs
Alan Tait|62|p|
Gregor Townsend|82|p|Townsend;Toony
Tom Smith|66|p|
Keith Wood|84|p|Woody
Paul Wallace|60|p|
Jeremy Davidson|56|p|
John Bentley|64|p|Bentley
Allan Bateman|60|p|Bateman
Eric Miller|52|p|
Rob Wainwright|56|p|Wainwright
Barry Williams|44|p|
Dai Young|62|p|
Doddie Weir|80|p|Weir
Rob Howley|74|p|Howley
Scott Quinnell|76|p|
Leigh Halfpenny|86|p|Halfpenny
George North|88|p|
Johnny Sexton|93|p|Sexton;Jonathan Sexton
Alun Wyn Jones|92|p|AWJ
Jamie Roberts|82|p|
Jonathan Davies|80|p|Foxy
Adam Jones|76|p|
Mike Phillips|78|p|
Tommy Bowe|80|p|Bowe
Seán O'Brien|76|p|Sean O'Brien;Tullow Tank
Taulupe Faletau|82|p|Faletau;Toby Faletau
Alex Corbisiero|62|p|Corbisiero
Dan Lydiate|68|p|Lydiate
Richard Hibbard|64|p|Hibbard
Geoff Parling|58|p|Parling
Sam Warburton|88|p|Warburton
Brian O'Driscoll|96|p|BOD;O'Driscoll
Paul O'Connell|92|p|O'Connell
Conor Murray|82|p|
Owen Farrell|94|p|
Manu Tuilagi|84|p|Tuilagi
Stuart Hogg|86|p|Hogg
Alex Cuthbert|62|p|Cuthbert
Sean Maitland|60|p|Maitland
Simon Zebo|72|p|Zebo
Rob Kearney|76|p|
Jamie Heaslip|76|p|Heaslip
Tom Croft|66|p|Croft
Ian Evans|52|p|
Richie Gray|66|p|
Dan Cole|78|p|
Rory Best|80|p|
Cian Healy|74|p|
Mako Vunipola|78|p|
Tom Youngs|66|p|
Ben Youngs|82|p|
Justin Tipuric|74|p|Tipuric
Matt Stevens|60|p|
Ryan Grant|42|p|
Christian Wade|68|p|
Brad Barritt|60|p|Barritt
Billy Twelvetrees|54|p|Twelvetrees
Shane Williams|90|p|
Richie McCaw|95|p|McCaw
Siya Kolisi|93|p|Kolisi
Francois Pienaar|88|p|Pienaar
John Smit|78|p|
John Eales|82|p|Eales;Nobody
David Kirk|62|p|
Nick Farr-Jones|70|p|Farr-Jones
Clive Woodward|92|c|Sir Clive Woodward
Rassie Erasmus|90|c|Erasmus
Steve Hansen|82|c|
Graham Henry|82|c|
Jake White|72|c|
Jacques Nienaber|68|c|Nienaber
Kitch Christie|52|c|
Bob Dwyer|58|c|Dwyer
Rod Macqueen|56|c|Macqueen
Brian Lochore|52|c|Lochore
Jonah Lomu|98|p|Lomu
Bryan Habana|90|p|Habana
Julian Savea|76|p|
Will Jordan|78|p|
Doug Howlett|72|p|Howlett
Josh Adams|68|p|
Drew Mitchell|64|p|
Mils Muliaina|66|p|Muliaina
Marc Ellis|50|p|
Charlie Hodgson|72|p|
George Ford|84|p|
Andy Goode|68|p|
Nick Evans|64|p|
Freddie Burns|62|p|
Stephen Myler|52|p|Myler
Olly Barkley|58|p|Barkley
Jimmy Gopperth|54|p|Gopperth
Gareth Steenson|48|p|Steenson
Chris Ashton|82|p|Ashton
Danny Care|82|p|
Jonny May|82|p|
Mark Cueto|74|p|Cueto
Tom Varndell|58|p|Varndell
Mike Brown|76|p|
Matt Banahan|64|p|Banahan
Paul Sackey|60|p|Sackey
Steve Hanley|46|p|
Richard Wigglesworth|66|p|Wigglesworth
Alex Goode|66|p|
Steve Borthwick|80|c|Borthwick
George Chuter|48|p|Chuter
Alex Waller|44|p|
Phil Dowson|46|p|Dowson
Antoine Dupont|95|p|Dupont
Vincent Clerc|66|p|Clerc
James Lowe|76|p|
Shane Horgan|66|p|
Damian Penaud|76|p|Penaud
Andrew Trimble|58|p|Trimble
Juan Imhoff|54|p|Imhoff
Dafydd James|50|p|
Ronan O'Gara|90|p|ROG;O'Gara
Dan Biggar|82|p|Biggar
Stephen Jones|72|p|
Morgan Parra|66|p|Parra
Dimitri Yachvili|62|p|Yachvili
Diego Domínguez|60|p|Diego Dominguez
David Humphreys|58|p|Humphreys
Leo Cullen|72|c|
Mark McCall|66|c|McCall
Joe Schmidt|80|c|Schmidt
Warren Gatland|92|c|Gatland;Gats
Guy Novès|62|c|Guy Noves
Declan Kidney|66|c|Kidney
Rob Baxter|70|c|Baxter
Michael Cheika|76|c|Cheika
Ian McGeechan|84|c|Geech;Sir Ian McGeechan
Bernard Laporte|68|c|Laporte
Ugo Mola|58|c|Mola
Andy Robinson|68|c|
Yannick Bru|48|c|
Harry Williams|36|c|
John Steele|36|c|
Laurent Seigne|34|c|Seigne
Peter Stringer|72|p|Stringer
Anthony Foley|74|p|Axel Foley;Axel
Donncha O'Callaghan|70|p|O'Callaghan
John Hayes|66|p|The Bull
David Wallace|64|p|
Jerry Flannery|62|p|Flannery
Denis Leamy|58|p|Leamy
Marcus Horan|56|p|
Trevor Halstead|42|p|Halstead
Shaun Payne|40|p|
Ian Dowling|38|p|
Anthony Horgan|40|p|
John Kelly|36|p|
Alan Quinlan|58|p|Quinlan
Mick O'Driscoll|42|p|
Louis Bielle-Biarrey|78|p|Bielle-Biarrey;LBB
Martyn Williams|70|p|Nugget
Jacob Stockdale|62|p|Stockdale
Hamish Watson|64|p|
Gordon D'Arcy|70|p|D'Arcy
Tommaso Menoncello|58|p|Menoncello
Andrea Masi|46|p|Masi
Chris Paterson|70|p|Mossy
Finn Russell|88|p|
Thomas Ramos|72|p|Ramos
Eddie Jones|92|c|
Stuart Lancaster|76|c|Lancaster
Brian Ashton|56|c|
Jack Rowell|56|c|Rowell
Geoff Cooke|50|c|
Ross Ford|58|p|
Sean Lamont|58|p|
Jonny Gray|64|p|
Mike Blair|58|p|
Zander Fagerson|62|p|Fagerson
Grant Gilchrist|54|p|Gilchrist
Scott Murray|52|p|
Gethin Jenkins|72|p|
Gareth Thomas|80|p|Alfie
Stephen Ferris|66|p|Ferris
Luke Fitzgerald|60|p|
Tomás O'Leary|52|p|Tomas O'Leary
Paddy Wallace|48|p|
Geordan Murphy|66|p|
Beauden Barrett|88|p|
Cheslin Kolbe|88|p|Kolbe
Makazole Mapimpi|74|p|Mapimpi
John Kirwan|72|p|Kirwan
Tony Woodcock|58|p|Woodcock
Ma'a Nonu|82|p|Nonu
Thierry Dusautoir|74|p|Dusautoir
Lote Tuqiri|64|p|Tuqiri
Michael Jones|68|p|
David Pocock|78|p|Pocock
Nehe Milner-Skudder|58|p|Milner-Skudder
Tevita Kuridrani|52|p|Kuridrani
Ben Tune|48|p|
Owen Finegan|44|p|Finegan
Tony Daly|40|p|
Pierre Berbizier|46|p|Berbizier
Joel Stransky|76|p|Stransky
Dan Carter|95|p|Daniel Carter;DC
Andrew Mehrtens|70|p|Mehrtens
Grant Fox|64|p|
Ayumu Goromaru|66|p|Goromaru
Michael Leitch|72|p|Leitch
Karne Hesketh|50|p|Hesketh
Amanaki Mafi|52|p|Mafi
Kotaro Matsushima|58|p|Matsushima
Fumiaki Tanaka|50|p|
Shota Horie|50|p|Horie
Luke Thompson|44|p|
Yu Tamura|48|p|Tamura
Male Sa'u|34|p|Male Sau
Akihito Yamada|38|p|Yamada
Harumichi Tatekawa|36|p|Tatekawa
Kosei Ono|32|p|
Hitoshi Ono|36|p|Hitoshi
Hendrik Tui|34|p|
Michael Broadhurst|32|p|Broadhurst
Kensuke Hatakeyama|32|p|Hatakeyama
Masataka Mikami|28|p|Mikami
Takeshi Kizu|28|p|Kizu
Keita Inagaki|40|p|Inagaki
Hiroshi Yamashita|28|p|Yamashita
Shinya Makabe|28|p|Makabe
Atsushi Hiwasa|30|p|Hiwasa
Anthony Watson|74|p|
Maro Itoje|92|p|Itoje
Jamie George|80|p|
Courtney Lawes|80|p|Lawes
Dylan Hartley|78|p|Hartley
Joe Marler|82|p|Marler
Finlay Calder|60|p|Calder
Gavin Hastings|82|p|
Andy Farrell|88|c|
`

// ---------- distractors ----------
// Well-known people who are not an answer to anything here (yet): they fill the suggestion list, and make the obvious
// wrong answers pickable.
const DISTRACTORS = `
Chris Robshaw|78|p|Robshaw
Billy Vunipola|80|p|
Marcus Smith|86|p|
Ellis Genge|80|p|Genge
Tom Curry|80|p|
Sam Underhill|70|p|Underhill
Henry Slade|72|p|Slade
Elliot Daly|76|p|Daly
Jonathan Joseph|66|p|
Jack Nowell|72|p|Nowell
Kyle Sinckler|76|p|Sinckler
Joe Launchbury|66|p|Launchbury
George Kruis|64|p|Kruis
James Haskell|80|p|Haskell
Toby Flood|68|p|Flood
Ben Foden|68|p|Foden
Delon Armitage|58|p|
Steffon Armitage|56|p|
Nick Easter|66|p|
Andrew Sheridan|62|p|Sheridan
Mathew Tait|60|p|
Danny Cipriani|80|p|Cipriani
Ugo Monye|74|p|Monye
David Strettle|52|p|Strettle
Riki Flutey|52|p|Flutey
Shontayne Hape|44|p|Hape
Tom Wood|58|p|
Ben Morgan|56|p|
Luther Burrell|52|p|Burrell
Sam Burgess|72|p|
Semesa Rokoduguni|50|p|Rokoduguni
Marland Yarde|46|p|Yarde
Nathan Hughes|52|p|
Ben Te'o|56|p|Ben Teo
Joe Cokanasiga|58|p|Cokanasiga
Ollie Lawrence|64|p|
Freddie Steward|72|p|Steward
Ben Earl|74|p|
Alex Mitchell|66|p|
Immanuel Feyi-Waboso|70|p|Feyi-Waboso
Henry Pollock|78|p|Pollock
Tommy Freeman|72|p|
Fin Smith|74|p|
Chandler Cunningham-South|62|p|Cunningham-South
Ollie Chessum|64|p|Chessum
Sam Simmonds|62|p|
Henry Arundell|68|p|Arundell
Max Malins|54|p|Malins
Alex Dombrandt|58|p|Dombrandt
Luke Cowan-Dickie|66|p|Cowan-Dickie
Will Stuart|52|p|
Zach Mercer|58|p|
James Simpson-Daniel|58|p|Simpson-Daniel;Sinbad
Olly Morgan|36|p|
Tom Rees|44|p|
Tom Palmer|46|p|
Louis Deacon|46|p|Deacon
Lee Mears|48|p|Mears
Harry Ellis|54|p|
Shane Geraghty|44|p|Geraghty
Dave Attwood|44|p|Attwood
Hugh Vyvyan|40|p|Vyvyan
Jamie Noon|46|p|Noon
Henry Paul|56|p|
Charlie Sharples|42|p|Sharples
Sam Vesty|38|p|Vesty
Alex Sanderson|48|c|
Pat Sanderson|40|p|
Jim Mallinder|46|c|Mallinder
Conor O'Shea|58|c|O'Shea
Paul Gustard|48|c|Gustard
Shaun Edwards|78|c|
Steve Diamond|52|c|
Pat Lam|52|c|
Johann van Graan|44|c|Van Graan
George Skivington|40|c|Skivington
Sam Davies|44|p|
Rhys Priestland|60|p|Priestland
James Hook|66|p|Hook
Gavin Henson|78|p|Henson
Lee Byrne|62|p|Byrne
Tom Shanklin|58|p|Shanklin
Ryan Jones|62|p|
Dwayne Peel|62|p|Peel
Colin Charvis|62|p|Charvis
Michael Owen|50|p|
Gareth Cooper|42|p|
Mark Jones|46|p|
Matthew Rees|50|p|
Ken Owens|68|p|The Sheriff
Liam Williams|76|p|
Josh Navidi|58|p|Navidi
Ross Moriarty|58|p|Moriarty
Aaron Wainwright|56|p|
Louis Rees-Zammit|80|p|Rees-Zammit;LRZ
Gareth Davies|60|p|
Rhys Webb|60|p|Webb
Tomos Williams|58|p|
Jac Morgan|66|p|
Dewi Lake|56|p|
Scott Williams|52|p|
Hadleigh Parkes|54|p|Parkes
Gareth Anscombe|58|p|Anscombe
Sam Parry|32|p|
Luke Charteris|52|p|Charteris
Bradley Davies|48|p|
Ian Gough|44|p|Gough
Andy Powell|52|p|
Robert Jones|56|p|
Craig Quinnell|48|p|
Arwel Thomas|44|p|
Garin Jenkins|42|p|
Mike Ruddock|48|c|Ruddock
Wayne Pivac|58|c|Pivac
Steve Tandy|42|c|Tandy
Peter O'Mahony|80|p|O'Mahony
Tadhg Furlong|80|p|Furlong
Tadhg Beirne|76|p|Beirne
Caelan Doris|76|p|Doris
Josh van der Flier|74|p|Van der Flier
Bundee Aki|78|p|Aki
Garry Ringrose|74|p|Ringrose
Robbie Henshaw|74|p|Henshaw
Hugo Keenan|70|p|Keenan
Mack Hansen|70|p|
Jamison Gibson-Park|72|p|Gibson-Park
Dan Sheehan|74|p|
Andrew Porter|68|p|
James Ryan|68|p|
Iain Henderson|64|p|
Keith Earls|74|p|Earls
CJ Stander|70|p|Stander
Devin Toner|58|p|Toner
Jack McGrath|52|p|
Joey Carbery|62|p|Carbery
Jack Crowley|68|p|
Sam Prendergast|66|p|Prendergast
Ian Madigan|52|p|Madigan
Paddy Jackson|52|p|
Eoin Reddan|52|p|Reddan
Isaac Boss|40|p|
Mike Ross|46|p|
Malcolm O'Kelly|56|p|O'Kelly
Girvan Dempsey|52|p|Dempsey
Denis Hickie|58|p|Hickie
Kevin Maggs|48|p|Maggs
Simon Easterby|56|p|
Mick Galwey|52|p|Galwey
Peter Clohessy|50|p|Clohessy;The Claw
Eric Elwood|48|p|Elwood
Simon Geoghegan|54|p|Geoghegan
Nick Popplewell|46|p|Popplewell
Eddie O'Sullivan|52|c|
Greig Laidlaw|72|p|Laidlaw
John Barclay|58|p|
Tommy Seymour|54|p|
Duhan van der Merwe|78|p|Van der Merwe
Darcy Graham|66|p|
Blair Kinghorn|68|p|Kinghorn
Huw Jones|62|p|
Sione Tuipulotu|70|p|Tuipulotu
Rory Darge|54|p|Darge
Jamie Ritchie|58|p|
Pierre Schoeman|52|p|Schoeman
WP Nel|50|p|
Ali Price|58|p|
Ben White|52|p|
Jim Hamilton|52|p|
Kelly Brown|46|p|
Nathan Hines|52|p|Hines
Jason White|54|p|
Simon Taylor|50|p|
Chris Cusiter|46|p|Cusiter
Dan Parks|52|p|
Thom Evans|50|p|
Max Evans|44|p|
Euan Murray|46|p|
Allan Jacobsen|44|p|Jacobsen;Chunk
Kenny Logan|62|p|
Bryan Redpath|50|p|Redpath
Gary Armstrong|58|p|
Craig Chalmers|52|p|Chalmers
Scott Hastings|58|p|
Tony Stanger|48|p|Stanger
David Sole|58|p|Sole
John Jeffrey|56|p|JJ
Derek White|40|p|
Damian Cronin|38|p|
Vern Cotter|52|c|Cotter
Jim Telfer|62|c|Telfer
Sergio Parisse|80|p|Parisse
Martin Castrogiovanni|70|p|Castrogiovanni;Castro
Mauro Bergamasco|54|p|
Mirco Bergamasco|52|p|
Alessandro Troncon|46|p|Troncon
Michele Lamaro|48|p|Lamaro
Ange Capuozzo|60|p|Capuozzo
Paolo Garbisi|52|p|Garbisi
Leonardo Ghiraldini|44|p|Ghiraldini
Marco Bortolami|42|p|Bortolami
Serge Blanco|72|p|Blanco
Philippe Sella|64|p|Sella
Fabien Galthié|76|c|Fabien Galthie;Galthié
Fabien Pelous|60|p|Pelous
Raphaël Ibañez|58|p|Raphael Ibanez
Christophe Dominici|62|p|Dominici
Christophe Lamaison|52|p|Lamaison
Émile Ntamack|54|p|Emile Ntamack
Romain Ntamack|74|p|
Thomas Castaignède|58|p|Thomas Castaignede;Castaignède
Olivier Magne|54|p|Magne
Serge Betsen|60|p|Betsen
Imanol Harinordoquy|62|p|Harinordoquy
Sébastien Chabal|84|p|Sebastien Chabal;Chabal;Caveman
Frédéric Michalak|68|p|Frederic Michalak;Michalak
Yannick Jauzion|58|p|Jauzion
Cédric Heymans|50|p|Cedric Heymans
Aurélien Rougerie|54|p|Aurelien Rougerie
Julien Bonnaire|46|p|Bonnaire
William Servat|46|p|Servat
Nicolas Mas|42|p|
Lionel Nallet|46|p|Nallet
Maxime Médard|52|p|Maxime Medard
Wesley Fofana|58|p|Fofana
Mathieu Bastareaud|68|p|Bastareaud
Louis Picamoles|58|p|Picamoles
Guilhem Guirado|50|p|Guirado
Gaël Fickou|62|p|Gael Fickou
Grégory Alldritt|66|p|Gregory Alldritt;Alldritt
Charles Ollivon|62|p|Ollivon
Matthieu Jalibert|66|p|Jalibert
Julien Marchand|52|p|
Cyril Baille|50|p|Baille
Uini Atonio|54|p|Atonio
Peato Mauvaka|52|p|Mauvaka
Marc Lièvremont|44|c|Marc Lievremont
Philippe Saint-André|52|c|Philippe Saint-Andre
Sean Fitzpatrick|76|p|Fitzpatrick
Zinzan Brooke|76|p|Zinzan
Jeff Wilson|62|p|Goldie
Christian Cullen|74|p|Cullen
Tana Umaga|76|p|Umaga
Justin Marshall|62|p|
Carlos Spencer|66|p|Spencer
Joe Rokocoko|62|p|Rokocoko
Jerry Collins|66|p|
Keven Mealamu|58|p|Mealamu
Conrad Smith|66|p|
Sonny Bill Williams|88|p|SBW
Kieran Read|76|p|Read
Sam Whitelock|72|p|Whitelock
Brodie Retallick|74|p|Retallick
Aaron Smith|74|p|
Ben Smith|66|p|
Israel Dagg|62|p|Dagg
Cory Jane|52|p|
Piri Weepu|58|p|Weepu
Stephen Donald|58|p|Beaver
Ardie Savea|82|p|
Rieko Ioane|72|p|
Richie Mo'unga|72|p|Richie Mounga;Mo'unga
Damian McKenzie|72|p|
Sam Cane|68|p|Cane
Dane Coles|62|p|Coles
Aaron Cruden|58|p|Cruden
Jordie Barrett|72|p|
Scott Barrett|64|p|
Wayne Shelford|66|p|Buck Shelford
Frank Bunce|52|p|Bunce
Josh Kronfeld|56|p|Kronfeld
Ian Jones|48|p|
Olo Brown|42|p|
Wayne Smith|48|c|
Ian Foster|58|c|
Scott Robertson|66|c|Razor
John Mitchell|52|c|
Joost van der Westhuizen|80|p|Joost
Chester Williams|62|p|
Os du Randt|62|p|Du Randt
André Joubert|52|p|Andre Joubert
James Small|54|p|
Mark Andrews|48|p|
Ruben Kruger|48|p|Kruger
Gary Teichmann|52|p|Teichmann
Henry Honiball|48|p|Honiball
Percy Montgomery|62|p|Montgomery
Jannie de Beer|52|p|De Beer
Bobby Skinstad|58|p|Skinstad
Victor Matfield|74|p|Matfield
Bakkies Botha|72|p|Bakkies
Schalk Burger|76|p|
Fourie du Preez|66|p|Du Preez
Jean de Villiers|62|p|
Butch James|52|p|
François Steyn|66|p|Francois Steyn;Frans Steyn
Morné Steyn|64|p|Morne Steyn
JP Pietersen|54|p|Pietersen
Tendai Mtawarira|72|p|Beast;The Beast
Bismarck du Plessis|58|p|
Duane Vermeulen|72|p|Vermeulen
Eben Etzebeth|82|p|Etzebeth
Pieter-Steph du Toit|80|p|Du Toit
Handré Pollard|80|p|Handre Pollard;Pollard
Faf de Klerk|82|p|Faf
Malcolm Marx|74|p|Marx
Damian de Allende|68|p|De Allende
Lukhanyo Am|66|p|
Willie le Roux|66|p|Le Roux
Steven Kitshoff|58|p|Kitshoff
Frans Malherbe|56|p|Malherbe
Ox Nché|62|p|Ox Nche
Kurt-Lee Arendse|62|p|Arendse
Manie Libbok|58|p|Libbok
Sacha Feinberg-Mngomezulu|68|p|Feinberg-Mngomezulu
Nick Mallett|56|c|Mallett
Heyneke Meyer|46|c|
Peter de Villiers|46|c|
David Campese|82|p|Campo;Campese
Michael Lynagh|72|p|Lynagh
Tim Horan|68|p|
Jason Little|52|p|
George Gregan|76|p|Gregan
Stephen Larkham|70|p|Larkham
Matt Burke|60|p|
Joe Roff|54|p|Roff
Toutai Kefu|52|p|Kefu
George Smith|64|p|
Phil Waugh|52|p|Waugh
Stirling Mortlock|60|p|Mortlock
Matt Giteau|70|p|Giteau
Chris Latham|58|p|Latham
Wendell Sailor|62|p|Sailor
Elton Flatley|46|p|Flatley
Adam Ashley-Cooper|62|p|Ashley-Cooper
Will Genia|66|p|Genia
Quade Cooper|72|p|
Kurtley Beale|68|p|Beale
Israel Folau|80|p|Folau
Michael Hooper|76|p|Hooper
James O'Connor|66|p|
Stephen Moore|54|p|
James Horwill|52|p|Horwill
Bernard Foley|62|p|Foley
Marika Koroibete|66|p|Koroibete
Samu Kerevi|62|p|Kerevi
Robbie Deans|52|c|Deans
Dave Rennie|52|c|Rennie
Agustín Pichot|66|p|Agustin Pichot;Pichot
Felipe Contepomi|68|p|Contepomi
Juan Martín Hernández|62|p|Juan Martin Hernandez;El Mago
Pablo Matera|58|p|Matera
Nicolás Sánchez|56|p|Nicolas Sanchez
Julián Montoya|56|p|Julian Montoya
Brian Lima|56|p|The Chiropractor
Trevor Leota|48|p|Leota
Alesana Tuilagi|58|p|
Freddie Tuilagi|44|p|
Waisale Serevi|66|p|Serevi
Rupeni Caucaunibuca|62|p|Caucau;Caucaunibuca
Semi Radradra|68|p|Radradra
Nemani Nadolo|62|p|Nadolo
Leone Nakarawa|60|p|Nakarawa
Josua Tuisova|58|p|Tuisova
Levani Botia|54|p|Botia
Epi Taione|40|p|Taione
Mamuka Gorgodze|56|p|Gorgodze;Gorgodzilla
Gareth Rees|44|p|
Todd Clever|40|p|Clever
Schalk Brits|62|p|Brits
Thomas Waldrom|50|p|Waldrom;Thomas the Tank
Chris Harris|48|p|
Sam Skinner|42|p|
Jack Yeandle|36|p|Yeandle
Jannie du Plessis|46|p|
Jacques Burger|52|p|
Jamie Gibson|32|p|
Neil de Kock|36|p|De Kock
Jackson Wray|42|p|Wray
Ben Franks|42|p|
Christian Day|40|p|
Lee Dickson|44|p|Dickson
Jordan Crane|38|p|
Marcos Ayerza|46|p|Ayerza
`

const people = []
const seen = new Set()
const names = new Set()
for (const line of `${RAW}\n${DISTRACTORS}`.split('\n').map(l => l.trim()).filter(Boolean)) {
  const [name, fame, k, al = '', idOverride] = line.split('|')
  const id = idOverride || slug(name)
  if (seen.has(id))
    throw new Error(`duplicate id ${id}`)
  if (names.has(name))
    throw new Error(`duplicate name ${name}`)
  seen.add(id)
  names.add(name)
  people.push({
    id,
    name,
    aliases: al ? al.split(';').map(s => s.trim()).filter(Boolean) : [],
    kind: k === 'c' ? 'coach' : 'player',
    fame: Number(fame),
  })
}

// ---------- questions ----------
// answers: "id share, id share, ..."
function A(s) {
  return s.trim().split(/\s*,\s*/).map((p) => {
    const [person, share] = p.split(/\s+/)
    if (!seen.has(person))
      throw new Error(`answer ${person} is not in the people list`)
    return { person, share: Number(share) }
  })
}

const W = 'https://en.wikipedia.org/wiki/'
const Q = [
  {
    id: 'england-2003-final-xv',
    prompt: 'Name a player who started the 2003 World Cup final for England',
    topic: 'england',
    answerType: 'player',
    difficulty: 'easy',
    answers: A(`jonny-wilkinson 0.22, martin-johnson 0.14, jason-robinson 0.09, lawrence-dallaglio 0.08, matt-dawson 0.05,
      will-greenwood 0.05, mike-tindall 0.04, ben-cohen 0.03, josh-lewsey 0.03, phil-vickery 0.03, richard-hill 0.025,
      neil-back 0.025, steve-thompson 0.02, ben-kay 0.012, trevor-woodman 0.008`),
    sources: [`${W}2003_Rugby_World_Cup_final`],
    notes: 'The starting fifteen. Leonard, Moody, Catt and Balshaw came off the bench and are not valid; West, Corry and Bracken stayed on it.',
  },
  {
    id: 'rwc-winning-coach',
    prompt: 'Name a head coach who has won the men\'s Rugby World Cup (1987–2023)',
    topic: 'coaches',
    answerType: 'coach',
    difficulty: 'medium',
    answers: A(`clive-woodward 0.28, rassie-erasmus 0.16, steve-hansen 0.10, graham-henry 0.10, jake-white 0.05,
      jacques-nienaber 0.03, kitch-christie 0.02, bob-dwyer 0.015, rod-macqueen 0.015, brian-lochore 0.01`),
    sources: [`${W}Rugby_World_Cup_records`],
    notes: 'Ten coaches for ten tournaments. Nienaber was head coach in 2023, with Erasmus as director of rugby: only Nienaber counts for 2023.',
  },
  {
    id: 'premiership-top-ten-tries',
    prompt: 'Name one of the ten highest try scorers in Premiership history',
    topic: 'premiership',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`chris-ashton 0.25, christian-wade 0.10, danny-care 0.08, jonny-may 0.08, mark-cueto 0.06,
      tom-varndell 0.05, mike-brown 0.04, matt-banahan 0.025, paul-sackey 0.02, steve-hanley 0.01`),
    sources: [`${W}Premiership_Rugby`],
    notes: 'The table as it stood on 5 December 2026: Ashton 101, Wade 100, Varndell 92, Cueto 90, Care 85, May 78, Hanley 75, Brown 72, Banahan 71, Sackey 69. Wade is still playing, so the order can change.',
  },
  {
    id: 'six-nations-player-of-championship',
    prompt: 'Name a Six Nations Player of the Championship (2004–2026)',
    topic: 'six-nations',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`antoine-dupont 0.20, brian-odriscoll 0.14, stuart-hogg 0.07, alun-wyn-jones 0.05, shane-williams 0.05,
      paul-oconnell 0.04, louis-bielle-biarrey 0.04, leigh-halfpenny 0.03, tommy-bowe 0.015, mike-brown 0.015,
      martyn-williams 0.012, dan-lydiate 0.01, jacob-stockdale 0.01, hamish-watson 0.01, gordon-darcy 0.008,
      tommaso-menoncello 0.008, andrea-masi 0.003`),
    sources: [`${W}Six_Nations_Championship`, `${W}Six_Nations_Player_of_the_Championship`],
    notes: 'Seventeen winners in 23 years: O\'Driscoll and Dupont three times each, Hogg and Bielle-Biarrey twice.',
  },
  {
    id: 'munster-2006-final-xv',
    prompt: 'Name a player who started the 2006 Heineken Cup final for Munster',
    topic: 'european-cup',
    answerType: 'player',
    difficulty: 'hard',
    answers: A(`ronan-ogara 0.16, paul-oconnell 0.15, peter-stringer 0.10, anthony-foley 0.07, donncha-ocallaghan 0.04,
      john-hayes 0.04, david-wallace 0.03, jerry-flannery 0.03, denis-leamy 0.02, marcus-horan 0.02,
      trevor-halstead 0.015, shaun-payne 0.008, ian-dowling 0.006, anthony-horgan 0.005, john-kelly 0.004`),
    sources: [`${W}2006_Heineken_Cup_final`],
    notes: 'Munster 23–19 Biarritz, Cardiff. The starting fifteen: Quinlan, Mick O\'Driscoll and Pucciariello came on and are not valid.',
  },
  {
    id: 'rwc-winning-captain',
    prompt: 'Name a captain who has lifted the men\'s Rugby World Cup (1987–2023)',
    topic: 'world-cups',
    answerType: 'player',
    difficulty: 'easy',
    answers: A(`richie-mccaw 0.28, martin-johnson 0.20, siya-kolisi 0.16, francois-pienaar 0.10, john-smit 0.04,
      john-eales 0.04, david-kirk 0.015, nick-farr-jones 0.015`),
    sources: [`${W}Rugby_World_Cup_records`],
    notes: 'Eight captains for ten tournaments: McCaw (2011, 2015) and Kolisi (2019, 2023) twice each.',
  },
  {
    id: 'lions-2013-third-test-xv',
    prompt: 'Name a player who started the Lions\' series-winning third Test against Australia in 2013',
    topic: 'lions',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`leigh-halfpenny 0.16, george-north 0.13, johnny-sexton 0.10, alun-wyn-jones 0.09, jamie-roberts 0.06,
      jonathan-davies 0.05, adam-jones 0.04, mike-phillips 0.035, tommy-bowe 0.03, sean-obrien 0.03,
      taulupe-faletau 0.03, alex-corbisiero 0.02, dan-lydiate 0.015, richard-hibbard 0.012, geoff-parling 0.008`),
    sources: [`${W}2013_British_%26_Irish_Lions_tour_to_Australia`],
    notes: 'Lions 41–16, Sydney, 6 July 2013. Brian O\'Driscoll was left out of the 23 and Sam Warburton was injured, so neither is valid; Alun Wyn Jones was captain.',
  },
  {
    id: 'england-head-coach-since-1988',
    prompt: 'Name a head coach of the England men\'s team since 1988',
    topic: 'coaches',
    answerType: 'coach',
    difficulty: 'easy',
    answers: A(`eddie-jones 0.25, clive-woodward 0.20, steve-borthwick 0.12, martin-johnson 0.08, stuart-lancaster 0.08,
      andy-robinson 0.03, brian-ashton 0.025, jack-rowell 0.015, geoff-cooke 0.012, rob-andrew 0.003`),
    sources: [`${W}England_national_rugby_union_team`],
    notes: 'Cooke (1988) to Borthwick. Johnson was team manager, which the source lists with the head coaches. Rob Andrew took the two Tests in New Zealand in 2008 and is on the list, so he counts.',
  },
  {
    id: 'european-cup-top-ten-points',
    prompt: 'Name one of the ten highest points scorers in European Cup history',
    topic: 'european-cup',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`ronan-ogara 0.30, owen-farrell 0.14, johnny-sexton 0.14, dan-biggar 0.04, stephen-jones 0.03,
      leigh-halfpenny 0.03, morgan-parra 0.015, dimitri-yachvili 0.012, diego-dominguez 0.01, david-humphreys 0.008`),
    sources: [`${W}European_Rugby_Champions_Cup`],
    notes: 'The Heineken Cup and Champions Cup together. The table as it stood on 5 December 2026: O\'Gara 1,365, Farrell 874, Stephen Jones 869, Sexton 784, Yachvili 661, Domínguez 645, Biggar 634, Parra 569, Humphreys 564, Halfpenny 523.',
  },
  {
    id: 'japan-2015-beat-south-africa',
    prompt: 'Name a player who played for Japan in the win over South Africa at the 2015 World Cup',
    topic: 'cult-heroes',
    answerType: 'player',
    difficulty: 'hard',
    answers: A(`ayumu-goromaru 0.14, michael-leitch 0.12, karne-hesketh 0.08, amanaki-mafi 0.03, kotaro-matsushima 0.025,
      fumiaki-tanaka 0.015, shota-horie 0.015, luke-thompson 0.012, yu-tamura 0.01, keita-inagaki 0.003, male-sau 0.005,
      akihito-yamada 0.005, harumichi-tatekawa 0.004, kosei-ono 0.003, hitoshi-ono 0.003, hendrik-tui 0.003,
      michael-broadhurst 0.003, kensuke-hatakeyama 0.002, masataka-mikami 0.002, takeshi-kizu 0.002,
      hiroshi-yamashita 0.002, shinya-makabe 0.002, atsushi-hiwasa 0.002`),
    sources: [`${W}2015_Rugby_World_Cup_Pool_B`, `${W}Japan_v_South_Africa_(2015_Rugby_World_Cup)`],
    notes: 'Japan 34–32 South Africa, Brighton, 19 September 2015. All 23 took the field: the fifteen who started and all eight replacements.',
  },
  {
    id: 'wales-100-caps',
    prompt: 'Name a player with 100 or more caps for the Wales men\'s team',
    topic: 'celtic-nations',
    answerType: 'player',
    difficulty: 'easy',
    answers: A(`alun-wyn-jones 0.30, george-north 0.10, dan-biggar 0.08, leigh-halfpenny 0.06, gethin-jenkins 0.05,
      taulupe-faletau 0.04, gareth-thomas 0.04, stephen-jones 0.03, martyn-williams 0.025`),
    sources: [`${W}Wales_national_rugby_union_team`, `${W}List_of_Wales_national_rugby_union_players`],
    notes: 'Caps for Wales only, not Lions Tests. Nine players as the source stood on 5 December 2026. Adam Jones (95), Jonathan Davies (96) and Ken Owens (91) fell short.',
  },
  {
    id: 'rwc-seven-tries-one-tournament',
    prompt: 'Name a player who scored seven or more tries at one men\'s Rugby World Cup',
    topic: 'world-cups',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`jonah-lomu 0.34, bryan-habana 0.14, julian-savea 0.08, will-jordan 0.07, doug-howlett 0.04,
      josh-adams 0.035, drew-mitchell 0.02, mils-muliaina 0.012, marc-ellis 0.008`),
    sources: [`${W}Rugby_World_Cup_records`],
    notes: 'Eight: Lomu 1999, Habana 2007, Savea 2015, Jordan 2023. Seven: Ellis 1995, Lomu 1995, Howlett 2003, Muliaina 2003, Mitchell 2007, Adams 2019.',
  },
  {
    id: 'premiership-top-ten-points',
    prompt: 'Name one of the ten highest points scorers in Premiership history',
    topic: 'premiership',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`owen-farrell 0.20, charlie-hodgson 0.12, george-ford 0.12, andy-goode 0.07, nick-evans 0.04,
      freddie-burns 0.03, stephen-myler 0.025, olly-barkley 0.02, jimmy-gopperth 0.015, gareth-steenson 0.01`),
    sources: [`${W}Premiership_Rugby`],
    notes: 'The table as it stood on 5 December 2026: Hodgson 2,625, Goode 2,285, Ford 2,065, Farrell 1,860, Myler 1,778, Gopperth 1,737, Evans 1,656, Steenson 1,651, Barkley 1,605, Burns 1,532. Jonny Wilkinson is not in the ten. Ford and Farrell are still playing.',
  },
  {
    id: 'lions-1997-first-test-xv',
    prompt: 'Name a player who started the Lions\' first Test against South Africa in 1997',
    topic: 'lions',
    answerType: 'player',
    difficulty: 'hard',
    answers: A(`martin-johnson 0.16, jeremy-guscott 0.12, neil-jenkins 0.09, scott-gibbs 0.09, matt-dawson 0.08,
      lawrence-dallaglio 0.06, keith-wood 0.06, gregor-townsend 0.04, ieuan-evans 0.03, richard-hill 0.02,
      tom-smith 0.015, alan-tait 0.015, paul-wallace 0.01, jeremy-davidson 0.008, tim-rodber 0.008`),
    sources: [`${W}1997_British_Lions_tour_to_South_Africa`],
    notes: 'Lions 25–16, Cape Town, 21 June 1997. The starting fifteen: Leonard came on. John Bentley and Neil Back started later Tests, not this one.',
  },
  {
    id: 'european-cup-winning-coach',
    prompt: 'Name a head coach who has won the European Cup (1996–2026)',
    topic: 'coaches',
    answerType: 'coach',
    difficulty: 'hard',
    answers: A(`ronan-ogara 0.12, leo-cullen 0.10, mark-mccall 0.10, joe-schmidt 0.08, warren-gatland 0.05, guy-noves 0.05,
      dean-richards 0.05, declan-kidney 0.04, rob-baxter 0.04, michael-cheika 0.03, ian-mcgeechan 0.03,
      bernard-laporte 0.03, ugo-mola 0.02, andy-robinson 0.012, yannick-bru 0.008, harry-williams 0.004,
      john-steele 0.003, laurent-seigne 0.002`),
    sources: [`${W}European_Rugby_Champions_Cup`],
    notes: 'The Heineken Cup and Champions Cup together, as the source\'s list of title-winning coaches stood on 5 December 2026: Novès 4; Laporte and McCall 3; Richards, Kidney, Schmidt, O\'Gara, Mola and Bru 2; Seigne, Robinson, Harry Williams, Steele, Gatland, McGeechan, Cheika, Cullen and Baxter 1.',
  },
  {
    id: 'six-nations-top-ten-points',
    prompt: 'Name one of the ten highest points scorers in the Six Nations (since 2000)',
    topic: 'six-nations',
    answerType: 'player',
    difficulty: 'easy',
    answers: A(`jonny-wilkinson 0.25, johnny-sexton 0.17, ronan-ogara 0.12, owen-farrell 0.10, neil-jenkins 0.03,
      leigh-halfpenny 0.03, stephen-jones 0.025, chris-paterson 0.02, finn-russell 0.02, thomas-ramos 0.012`),
    sources: [`${W}List_of_Six_Nations_Championship_records`],
    notes: 'The table as it stood on 5 December 2026: Sexton 566, O\'Gara 557, Wilkinson 546, Farrell 528, Stephen Jones 467, Halfpenny 424, Neil Jenkins 406, Paterson 403, Ramos 313, Russell 309. Check before launch whether the source counts Five Nations points for Jenkins. Ramos and Russell are still playing.',
  },
  {
    id: 'england-20-tries',
    prompt: 'Name a player who has scored 20 or more tries for the England men\'s team',
    topic: 'england',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`rory-underwood 0.18, jonny-may 0.12, jason-robinson 0.12, jeremy-guscott 0.06, will-greenwood 0.05,
      ben-cohen 0.05, chris-ashton 0.05, josh-lewsey 0.03, anthony-watson 0.03, mark-cueto 0.025, dan-luger 0.012`),
    sources: [`${W}List_of_England_national_rugby_union_team_records`],
    notes: 'Eleven players as the source stood on 5 December 2026: Underwood 49, May 36, Greenwood 31, Cohen 31, Guscott 30, Robinson 28, Luger 24, Watson 23, Lewsey 22, Ashton 20, Cueto 20.',
  },
  {
    id: 'ireland-2009-grand-slam-xv',
    prompt: 'Name a player who started for Ireland against Wales when they won the 2009 Grand Slam',
    topic: 'celtic-nations',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`brian-odriscoll 0.20, ronan-ogara 0.15, paul-oconnell 0.12, tommy-bowe 0.06, jamie-heaslip 0.04,
      rob-kearney 0.04, john-hayes 0.02, stephen-ferris 0.02, gordon-darcy 0.02, donncha-ocallaghan 0.02,
      david-wallace 0.015, jerry-flannery 0.012, luke-fitzgerald 0.012, marcus-horan 0.01, tomas-oleary 0.008`),
    sources: [`${W}2009_Six_Nations_Championship`],
    notes: 'Wales 15–17 Ireland, Cardiff, 21 March 2009. The starting fifteen: Best, Court, Leamy, Stringer, Paddy Wallace and Geordan Murphy came on and are not valid.',
  },
  {
    id: 'rwc-final-try-scorer',
    prompt: 'Name a player who has scored a try in a men\'s Rugby World Cup final (1987–2023)',
    topic: 'world-cups',
    answerType: 'player',
    difficulty: 'hard',
    answers: A(`beauden-barrett 0.08, jason-robinson 0.08, cheslin-kolbe 0.08, makazole-mapimpi 0.06, john-kirwan 0.03,
      tony-woodcock 0.03, maa-nonu 0.03, thierry-dusautoir 0.02, lote-tuqiri 0.02, david-kirk 0.015, michael-jones 0.015,
      david-pocock 0.012, nehe-milner-skudder 0.012, tevita-kuridrani 0.006, ben-tune 0.006, owen-finegan 0.005,
      tony-daly 0.005, pierre-berbizier 0.003`),
    sources: [`${W}List_of_Rugby_World_Cup_finals`, `${W}1987_Rugby_World_Cup_final`, `${W}1991_Rugby_World_Cup_final`, `${W}1999_Rugby_World_Cup_final`, `${W}2003_Rugby_World_Cup_final`, `${W}2011_Rugby_World_Cup_final`, `${W}2015_Rugby_World_Cup_final`, `${W}2019_Rugby_World_Cup_final`, `${W}2023_Rugby_World_Cup_final`],
    notes: '1987 Jones, Kirk, Kirwan, Berbizier. 1991 Daly. 1999 Tune, Finegan. 2003 Tuqiri, Robinson. 2011 Woodcock, Dusautoir. 2015 Milner-Skudder, Nonu, Barrett, Pocock, Kuridrani. 2019 Mapimpi, Kolbe. 2023 Barrett. No tries in 1995 or 2007.',
  },
  {
    id: 'premiership-top-ten-appearances',
    prompt: 'Name one of the ten players with the most Premiership appearances',
    topic: 'premiership',
    answerType: 'player',
    difficulty: 'hard',
    answers: A(`danny-care 0.16, richard-wigglesworth 0.10, mike-brown 0.10, dan-cole 0.10, alex-goode 0.07,
      steve-borthwick 0.04, charlie-hodgson 0.04, george-chuter 0.012, alex-waller 0.01, phil-dowson 0.008`),
    sources: [`${W}Premiership_Rugby`],
    notes: 'The table as it stood on 5 December 2026: Wigglesworth 322, Care 294, Goode 282, Brown 281, Waller 273, Borthwick 265, Chuter 262, Dowson 262, Hodgson 254, Cole 254.',
  },
  {
    id: 'lions-coach-or-captain',
    prompt: 'Name a head coach or tour captain of the Lions (1989–2025)',
    topic: 'lions',
    answerType: 'any',
    difficulty: 'easy',
    answers: A(`warren-gatland 0.14, sam-warburton 0.12, martin-johnson 0.10, ian-mcgeechan 0.07, brian-odriscoll 0.07,
      maro-itoje 0.07, paul-oconnell 0.05, alun-wyn-jones 0.05, andy-farrell 0.05, clive-woodward 0.03,
      gavin-hastings 0.02, graham-henry 0.015, finlay-calder 0.008, gareth-thomas 0.004, conor-murray 0.004`),
    sources: [`${W}British_%26_Irish_Lions`],
    notes: 'Coaches: McGeechan (1989, 1993, 1997, 2009), Henry (2001), Woodward (2005), Gatland (2013, 2017, 2021), Farrell (2025). Captains: Calder, Hastings, Johnson (1997, 2001), O\'Driscoll, O\'Connell, Warburton (2013, 2017), Alun Wyn Jones, Itoje. Gareth Thomas took over the 2005 tour when O\'Driscoll was injured, and Conor Murray was named tour captain in 2021 while Jones was injured: both count. A captain for one Test only (Peter O\'Mahony, 2017) does not. Check before launch: the source page does not mention Murray\'s 2021 appointment, so it rests on the author\'s memory.',
  },
  {
    id: 'rwc-final-drop-goal',
    prompt: 'Name a player who has kicked a drop goal in a men\'s Rugby World Cup final',
    topic: 'cult-heroes',
    answerType: 'player',
    difficulty: 'easy',
    answers: A(`jonny-wilkinson 0.45, joel-stransky 0.12, dan-carter 0.08, andrew-mehrtens 0.012, grant-fox 0.008`),
    sources: [`${W}1987_Rugby_World_Cup_final`, `${W}1995_Rugby_World_Cup_final`, `${W}2003_Rugby_World_Cup_final`, `${W}2015_Rugby_World_Cup_final`, `${W}List_of_Rugby_World_Cup_finals`],
    notes: 'Fox 1987, Stransky (two) and Mehrtens 1995, Wilkinson 2003, Carter 2015. None in the other finals.',
  },
  {
    id: 'england-100-caps',
    prompt: 'Name a player with 100 or more caps for the England men\'s team',
    topic: 'england',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`ben-youngs 0.14, owen-farrell 0.12, jason-leonard 0.12, maro-itoje 0.10, dan-cole 0.08, jamie-george 0.06,
      george-ford 0.05, courtney-lawes 0.05, danny-care 0.04`),
    sources: [`${W}List_of_England_national_rugby_union_team_records`],
    notes: 'Caps for England only. Nine players as the source stood on 5 December 2026: Youngs 127, Cole 118, George 116, Leonard 114, Farrell 112, Ford 109, Itoje 106, Lawes 105, Care 101. Hartley (97), Marler (95) and Wilkinson (91) fell short.',
  },
  {
    id: 'scotland-ten-most-capped',
    prompt: 'Name one of the ten most-capped players for the Scotland men\'s team',
    topic: 'celtic-nations',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`stuart-hogg 0.20, finn-russell 0.16, chris-paterson 0.10, ross-ford 0.05, sean-lamont 0.04, jonny-gray 0.035,
      mike-blair 0.025, zander-fagerson 0.025, grant-gilchrist 0.015, scott-murray 0.012`),
    sources: [`${W}Scotland_national_rugby_union_team`],
    notes: 'The table as it stood on 5 December 2026: Ford 110, Paterson 109, Lamont 105, Hogg 100, Russell 98, Fagerson 88, Gilchrist 87, Murray 87, Blair 85, Jonny Gray 85. Four are still playing.',
  },
  {
    id: 'european-cup-27-tries',
    prompt: 'Name a player who has scored 27 or more tries in the European Cup',
    topic: 'european-cup',
    answerType: 'player',
    difficulty: 'hard',
    answers: A(`chris-ashton 0.14, brian-odriscoll 0.14, antoine-dupont 0.08, simon-zebo 0.06, vincent-clerc 0.05,
      james-lowe 0.05, tommy-bowe 0.04, shane-horgan 0.025, damian-penaud 0.025, andrew-trimble 0.012,
      juan-imhoff 0.01, dafydd-james 0.006`),
    sources: [`${W}European_Rugby_Champions_Cup`],
    notes: 'The Heineken Cup and Champions Cup together. Twelve players as the source stood on 5 December 2026: Ashton 41, Clerc 36, Zebo 35, O\'Driscoll 33, Imhoff 33, Lowe 31, Bowe 29, Dafydd James 29, Trimble 27, Horgan 27, Dupont 27, Penaud 27. Gordon D\'Arcy has 26.',
  },
]

const MATCHDAYS = [
  ['england-2003-final-xv', 'rwc-winning-coach', 'premiership-top-ten-tries', 'six-nations-player-of-championship', 'munster-2006-final-xv'],
  ['rwc-winning-captain', 'lions-2013-third-test-xv', 'england-head-coach-since-1988', 'european-cup-top-ten-points', 'japan-2015-beat-south-africa'],
  ['wales-100-caps', 'rwc-seven-tries-one-tournament', 'premiership-top-ten-points', 'lions-1997-first-test-xv', 'european-cup-winning-coach'],
  ['six-nations-top-ten-points', 'england-20-tries', 'ireland-2009-grand-slam-xv', 'rwc-final-try-scorer', 'premiership-top-ten-appearances'],
  ['lions-coach-or-captain', 'rwc-final-drop-goal', 'england-100-caps', 'scotland-ten-most-capped', 'european-cup-27-tries'],
]

const asked = new Set(MATCHDAYS.flat())
for (const q of Q) {
  if (!asked.has(q.id))
    throw new Error(`question ${q.id} is in no matchday`)
  for (const a of q.answers) a.share = Math.round(a.share * 1000) / 1000
}

fs.mkdirSync(OUT, { recursive: true })
const write = (f, o) => fs.writeFileSync(path.join(OUT, f), `${JSON.stringify(o, null, 2)}\n`)
write('people.json', { note: 'Fame values are estimates by the content author.', people })
write('questions.json', { note: 'Shares are estimates by the content author, not measured.', questions: Q })
write('matchdays.json', { matchdays: MATCHDAYS.map((questions, i) => ({ slot: i + 1, questions })) })
console.log('people', people.length, 'questions', Q.length)
