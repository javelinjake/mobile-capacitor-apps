// Generates people.json, questions.json, matchdays.json for Undisclosed Fee.
const fs = require('node:fs')
const path = require('node:path')
const process = require('node:process')

const OUT = process.argv[2]

function slug(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036F]/g, '').replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/Ø/g, 'O').replace(/ð/g, 'd').replace(/ß/g, 'ss').replace(/ł/g, 'l').toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

// "Name|fame|kind(p/m)|alias;alias|idOverride"
const RAW = `
Alan Shearer|98|p|Shearer
Teddy Sheringham|85|p|Sheringham
Andy Cole|85|p|Andrew Cole
Chris Sutton|75|p|
Dion Dublin|70|p|
Michael Owen|92|p|
Dwight Yorke|78|p|Yorke
Jimmy Floyd Hasselbaink|78|p|Hasselbaink
Kevin Phillips|65|p|
Thierry Henry|95|p|Henry
Ruud van Nistelrooy|85|p|Van Nistelrooy;RVN
Didier Drogba|90|p|Drogba
Cristiano Ronaldo|99|p|CR7
Nicolas Anelka|78|p|Anelka
Harry Kane|95|p|Kane
Wayne Rooney|97|p|Rooney
Mohamed Salah|94|p|Salah;Mo Salah
Sergio Agüero|90|p|Agüero;Kun Agüero
Frank Lampard|93|p|Lampard
Robbie Fowler|82|p|Fowler
Jermain Defoe|75|p|Defoe
Les Ferdinand|70|p|Sir Les
Jamie Vardy|85|p|Vardy
Robin van Persie|82|p|Van Persie;RVP
Son Heung-min|85|p|Son;Sonny
Robbie Keane|75|p|
Raheem Sterling|82|p|Sterling
Romelu Lukaku|82|p|Lukaku
Steven Gerrard|95|p|Gerrard;Stevie G
Ian Wright|85|p|Wrighty
Sadio Mané|82|p|Mané
Emile Heskey|72|p|Heskey
Ryan Giggs|92|p|Giggs
Peter Crouch|80|p|Crouch
Paul Scholes|88|p|Scholes
Darren Bent|60|p|
Matt Le Tissier|75|p|Le Tissier;Le God;Matthew Le Tissier
Alex Ferguson|97|m|Sir Alex Ferguson;Fergie
Arsène Wenger|92|m|Wenger
José Mourinho|95|m|Mourinho
Pep Guardiola|95|m|Guardiola
Jürgen Klopp|94|m|Klopp
Claudio Ranieri|75|m|Ranieri
Kenny Dalglish|85|p|King Kenny;Dalglish
Carlo Ancelotti|85|m|Ancelotti
Roberto Mancini|72|m|Mancini
Antonio Conte|78|m|Conte
Mikel Arteta|80|m|Arteta
Arne Slot|70|m|
Manuel Pellegrini|60|m|Pellegrini
Walter Winterbottom|25|m|
Alf Ramsey|70|m|Sir Alf Ramsey
Don Revie|55|m|
Ron Greenwood|35|m|
Bobby Robson|80|m|Sir Bobby Robson
Graham Taylor|60|m|
Terry Venables|70|m|El Tel;Venables
Glenn Hoddle|75|p|Hoddle
Kevin Keegan|85|p|Keegan;King Kev
Sven-Göran Eriksson|80|m|Sven;Eriksson
Steve McClaren|60|m|
Fabio Capello|70|m|Capello
Roy Hodgson|72|m|Hodgson
Sam Allardyce|75|m|Big Sam;Allardyce
Gareth Southgate|88|m|Southgate
Thomas Tuchel|78|m|Tuchel
Gordon Banks|75|p|
George Cohen|40|p|
Ray Wilson|35|p|
Nobby Stiles|60|p|Stiles
Jack Charlton|70|p|Big Jack;Jack
Bobby Moore|85|p|
Alan Ball|60|p|
Bobby Charlton|88|p|Sir Bobby Charlton
Martin Peters|50|p|
Geoff Hurst|75|p|Sir Geoff Hurst
Roger Hunt|40|p|
David Seaman|80|p|Seaman
David Platt|65|p|
Tony Adams|80|p|
Stuart Pearce|78|p|Psycho
Paul Ince|75|p|The Guv'nor
Darren Anderton|60|p|Sicknote
Steve McManaman|70|p|Macca;McManaman
Paul Gascoigne|92|p|Gazza;Gascoigne
Ole Gunnar Solskjær|85|p|Solskjær;Ole
Vladimír Šmicer|50|p|Šmicer
Xabi Alonso|80|p|
Sol Campbell|75|p|
Dirk Kuyt|65|p|Kuyt
Divock Origi|60|p|Origi
Kai Havertz|72|p|Havertz
Rodri|75|p|Rodrigo Hernández
George Graham|60|m|
Joe Royle|50|m|
Ruud Gullit|70|p|Gullit
Gianluca Vialli|65|p|Vialli
Gérard Houllier|65|m|Houllier
Rafael Benítez|78|m|Rafa Benítez;Benítez
Harry Redknapp|80|m|Redknapp;'Arry
Guus Hiddink|60|m|Hiddink
Graeme Souness|78|p|Souness
Billy McNeill|50|p|
Jimmy Johnstone|50|p|Jinky
Tommy Gemmell|40|p|
Ronnie Simpson|25|p|
Jim Craig|25|p|
Bobby Murdoch|30|p|
John Clark|20|p|
Willie Wallace|20|p|
Stevie Chalmers|30|p|
Bertie Auld|30|p|
Bobby Lennox|30|p|
Peter Schmeichel|88|p|
Gary Neville|88|p|
Ronny Johnsen|50|p|
Jaap Stam|75|p|Stam
Denis Irwin|65|p|
David Beckham|99|p|Beckham;Becks
Nicky Butt|65|p|
Jesper Blomqvist|40|p|
Gary Lineker|92|p|Lineker
Mark Wright|40|p|
Rio Ferdinand|85|p|
Joe Cole|75|p|
Mark Hughes|72|p|Sparky
Gary Pallister|60|p|Pallister
Paul McGrath|60|p|
Eric Cantona|92|p|Cantona;King Eric
Dennis Bergkamp|90|p|Bergkamp
David Ginola|75|p|Ginola
Dave Beasant|45|p|
Clive Goodyear|10|p|
Terry Phelan|35|p|
Vinnie Jones|80|p|
Eric Young|20|p|
Andy Thorn|15|p|
Terry Gibson|20|p|
Alan Cork|25|p|
John Fashanu|60|p|Fash;Fashanu
Lawrie Sanchez|40|p|
Dennis Wise|70|p|
John Scales|35|p|
Laurie Cunningham|40|p|
Mário Zagallo|40|m|Zagallo
Helmut Schön|25|m|
César Luis Menotti|25|m|Menotti
Enzo Bearzot|25|m|
Carlos Bilardo|30|m|
Franz Beckenbauer|70|p|Beckenbauer;Der Kaiser
Carlos Alberto Parreira|30|m|Parreira
Aimé Jacquet|25|m|
Luiz Felipe Scolari|55|m|Big Phil;Scolari
Marcello Lippi|50|m|Lippi
Vicente del Bosque|50|m|
Joachim Löw|55|m|Jogi Löw
Didier Deschamps|65|m|Deschamps
Lionel Scaloni|45|m|Scaloni
Jerzy Dudek|60|p|Dudek
Steve Finnan|40|p|
Jamie Carragher|85|p|Carragher;Carra
Sami Hyypiä|55|p|Hyypiä
Djimi Traoré|40|p|
Luis García|55|p|
John Arne Riise|55|p|Riise
Harry Kewell|60|p|Kewell
Milan Baroš|45|p|Baroš
Dietmar Hamann|60|p|Didi Hamann
Djibril Cissé|55|p|Cissé
Lee Sharpe|55|p|
Alan Mullery|30|p|
Trevor Cherry|20|p|
Ray Wilkins|60|p|Butch Wilkins
David Batty|55|p|
Alan Smith|55|p|
Robert Green|55|p|Rob Green
Kyle Walker|75|p|
Reece James|70|p|
Harry Maguire|80|p|Maguire
John Stones|75|p|
Luke Shaw|72|p|
Eusébio|70|p|
Gerd Müller|65|p|Gerd
Grzegorz Lato|15|p|
Mario Kempes|40|p|Kempes
Paolo Rossi|55|p|
Salvatore Schillaci|50|p|Toto Schillaci;Schillaci
Oleg Salenko|25|p|Salenko
Hristo Stoichkov|55|p|Stoichkov
Davor Šuker|50|p|Šuker
Ronaldo|92|p|Ronaldo Nazário;R9|ronaldo-nazario
Miroslav Klose|60|p|Klose
Thomas Müller|70|p|
David Villa|65|p|
Wesley Sneijder|55|p|Sneijder
James Rodríguez|55|p|
Kylian Mbappé|90|p|Mbappé
Patrick Vieira|88|p|Vieira
Robert Pires|75|p|Pires
Ashley Cole|85|p|
Jens Lehmann|65|p|Lehmann
Freddie Ljungberg|70|p|Ljungberg
Lauren|45|p|Lauren Etame Mayer
Kolo Touré|65|p|
Gilberto Silva|60|p|Gilberto
Ray Parlour|60|p|Parlour
Edu|45|p|
Martin Keown|65|p|Keown
Sylvain Wiltord|50|p|Wiltord
Nwankwo Kanu|60|p|Kanu
José Antonio Reyes|50|p|Reyes
Pascal Cygan|35|p|Cygan
Gaël Clichy|55|p|Clichy
Jérémie Aliadière|30|p|Aliadière
David Bentley|50|p|
Justin Hoyte|25|p|
Riyad Mahrez|80|p|Mahrez
N'Golo Kanté|85|p|Kanté
Kasper Schmeichel|70|p|
Wes Morgan|55|p|
Robert Huth|55|p|Huth
Danny Drinkwater|55|p|Drinkwater
Marc Albrighton|50|p|Albrighton
Shinji Okazaki|55|p|Okazaki
Christian Fuchs|50|p|Fuchs
Danny Simpson|40|p|
Leonardo Ulloa|40|p|Ulloa
Andy King|40|p|
Jeffrey Schlupp|40|p|Schlupp
Demarai Gray|45|p|
Nathan Dyer|35|p|
Gökhan Inler|30|p|Inler
Ritchie De Laet|20|p|
Andrej Kramarić|30|p|Kramarić
Marcin Wasilewski|20|p|
Daniel Amartey|25|p|
Yohan Benalouane|15|p|
Joe Dodoo|10|p|
Andy Roxburgh|35|m|
Craig Brown|50|m|
Berti Vogts|45|m|Vogts
Walter Smith|60|m|
Alex McLeish|60|m|Big Eck
George Burley|40|m|
Craig Levein|40|m|
Gordon Strachan|75|p|Strachan;Wee Gordon
Steve Clarke|65|m|
Matt Busby|65|m|Sir Matt Busby
Bob Paisley|65|m|Paisley
Joe Fagan|35|m|
Brian Clough|85|m|Cloughie;Old Big 'Ead
Tony Barton|20|m|
Roberto Di Matteo|60|p|Di Matteo
Bill Shankly|75|m|Shankly
Roy Evans|45|m|
Brendan Rodgers|65|m|
Roy Keane|92|p|Keano
John Terry|85|p|JT
Graeme Le Saux|65|p|Le Saux
Colin Hendry|60|p|
Tim Flowers|55|p|
Tim Sherwood|55|p|
Stuart Ripley|40|p|
Henning Berg|45|p|
Jason Wilcox|40|p|
Kevin Gallacher|45|p|
Mike Newell|35|p|
Paul Warhurst|30|p|
Ian Pearce|30|p|
Mark Atkins|15|p|
Robbie Slater|15|p|
Tony Gale|25|p|
Jeff Kenna|25|p|
Alan Wright|25|p|
Bobby Mimms|15|p|
Richard Witschge|15|p|
`
// ---------- distractors ----------
  + `
Jamie Redknapp|65|p|
Robbie Savage|60|p|
Gary Speed|65|p|
Craig Bellamy|65|p|
John Barnes|80|p|Barnesy
Peter Beardsley|70|p|
Ian Rush|78|p|
Chris Waddle|65|p|
Des Walker|55|p|
Terry Butcher|60|p|
Peter Shilton|75|p|Shilts
Chris Woods|35|p|
Nick Barmby|45|p|
Gareth Barry|60|p|
Gareth Bale|90|p|Bale
Gareth Ainsworth|30|p|
Gareth McAuley|30|p|
Kevin Davies|50|p|
Kevin Nolan|50|p|
Kevin De Bruyne|92|p|KDB;De Bruyne
Kevin Campbell|40|p|
Kevin Kilbane|35|p|
Kevin Doyle|35|p|
Kevin Richardson|20|p|
Phil Neville|65|p|
Neville Southall|60|p|
Carlton Cole|45|p|
Cole Palmer|85|p|
Carlton Palmer|45|p|
Anton Ferdinand|40|p|
Michael Carrick|75|p|Carrick
Owen Hargreaves|60|p|
Ledley King|60|p|
Jermaine Jenas|55|p|
Jermaine Pennant|45|p|
Shaun Wright-Phillips|55|p|
Bradley Wright-Phillips|25|p|
Billy Wright|35|p|
Theo Walcott|70|p|
Aaron Lennon|50|p|
Stewart Downing|50|p|
Scott Parker|55|p|
Joleon Lescott|45|p|
Glen Johnson|50|p|
Wes Brown|50|p|
Jonathan Woodgate|50|p|
Paul Robinson|55|p|
David James|65|p|
Ben Foster|50|p|
Joe Hart|70|p|
Jordan Pickford|75|p|Pickford
Jack Wilshere|65|p|Wilshere
Jack Grealish|80|p|Grealish
Jordan Henderson|75|p|Hendo
Phil Foden|85|p|Foden
Bukayo Saka|88|p|Saka
Declan Rice|85|p|
Jude Bellingham|90|p|Bellingham
Marcus Rashford|85|p|Rashford
Mason Mount|70|p|
Trent Alexander-Arnold|85|p|Trent
Kieran Trippier|70|p|Trippier
Dele Alli|70|p|Dele
Eric Dier|55|p|
Jesse Lingard|60|p|Lingard
Danny Welbeck|60|p|
Daniel Sturridge|65|p|Sturridge
Andy Carroll|60|p|
Rickie Lambert|45|p|
Jay Rodriguez|35|p|
Charlie Austin|35|p|
Troy Deeney|50|p|
Ollie Watkins|70|p|
Ivan Toney|60|p|
Callum Wilson|55|p|
Dominic Calvert-Lewin|60|p|
Tammy Abraham|55|p|
Ben Chilwell|60|p|
Ben White|55|p|
Aaron Ramsdale|50|p|
Nick Pope|50|p|
Conor Gallagher|55|p|
Kalvin Phillips|55|p|
Jarrod Bowen|60|p|
Eberechi Eze|60|p|
Anthony Gordon|55|p|
Marc Guéhi|55|p|
Andy Townsend|50|p|
Ray Houghton|50|p|
Steve Bruce|70|p|
Paul Parker|40|p|
Lee Dixon|55|p|
Nigel Winterburn|50|p|
Steve Bould|45|p|
David Rocastle|45|p|
Michael Thomas|50|p|
Paul Merson|65|p|Merse
Mark Bosnich|40|p|
Stan Collymore|55|p|
Robbie Earle|35|p|
Neil Ruddock|50|p|Razor
Julian Dicks|40|p|
Tony Cottee|45|p|
Peter Reid|50|p|
Duncan Ferguson|65|p|Big Dunc
Lee Chapman|30|p|
Andrei Kanchelskis|50|p|
Juninho|55|p|
Fabrizio Ravanelli|55|p|Ravanelli
Gianfranco Zola|80|p|Zola
Dan Petrescu|45|p|
Frank Leboeuf|50|p|
Marcel Desailly|60|p|
Faustino Asprilla|55|p|Tino Asprilla
Philippe Albert|45|p|
Rob Lee|45|p|
John Beresford|30|p|
Steve Watson|25|p|
Shaka Hislop|35|p|
Pavel Srníček|30|p|
Warren Barton|30|p|
Darren Peacock|25|p|
Keith Gillespie|30|p|
Nolberto Solano|40|p|
Kieron Dyer|50|p|
Shola Ameobi|45|p|
Georgi Kinkladze|40|p|Kinkladze
Uwe Rösler|35|p|
Niall Quinn|55|p|
Tony Yeboah|50|p|Yeboah
Lucas Radebe|45|p|
Gary McAllister|55|p|
Gary Kelly|30|p|
Ian Harte|35|p|
Mark Viduka|55|p|Viduka
Lee Bowyer|50|p|
David Hirst|35|p|
Benito Carbone|35|p|
Paolo Di Canio|70|p|Di Canio
Trevor Sinclair|45|p|
John Hartson|45|p|
Eyal Berkovic|30|p|
Steve Stone|30|p|
Jason McAteer|35|p|
Phil Babb|30|p|
Stig Inge Bjørnebye|30|p|
Patrik Berger|45|p|
Karl-Heinz Riedle|35|p|
Steve Harkness|15|p|
Dominic Matteo|30|p|
Rob Jones|30|p|
Tugay|45|p|Tugay Kerimoğlu
Jay-Jay Okocha|65|p|Okocha
Youri Djorkaeff|45|p|
Ivan Campo|40|p|
El Hadji Diouf|50|p|
Bruno N'Gotty|25|p|
Abdoulaye Faye|25|p|
Ricardo Fuller|35|p|
Rory Delap|45|p|
Matthew Etherington|30|p|
Mido|35|p|
Afonso Alves|30|p|
Benjani|35|p|
Yakubu|50|p|The Yak
Ade Akinbiyi|35|p|
Titus Bramble|40|p|
Marlon Harewood|35|p|
Bobby Zamora|45|p|
Dean Ashton|40|p|
Carlos Tevez|78|p|Tevez
Javier Mascherano|60|p|Mascherano
Ali Dia|35|p|
Emile Mpenza|25|p|
Tomas Brolin|40|p|
Florin Răducioiu|25|p|
Marco Boogers|20|p|
Bryan Roy|25|p|
Pierre van Hooijdonk|40|p|
Hamilton Ricard|30|p|
Massimo Taibi|35|p|
Winston Bogarde|35|p|
Mario Stanić|20|p|
Jordi Cruyff|40|p|
Karel Poborský|40|p|
Ronny Rosenthal|35|p|
Egil Østenstad|20|p|
Hermann Hreiðarsson|25|p|
Peter Odemwingie|35|p|
Shefki Kuqi|25|p|
Paul Dickov|35|p|
Shaun Goater|40|p|The Goat
Darren Huckerby|35|p|
Iain Dowie|35|p|
Micky Quinn|25|p|
Brian Deane|35|p|
Julian Joachim|25|p|
Dean Saunders|45|p|
Dalian Atkinson|40|p|
Ugo Ehiogu|40|p|
Steve Staunton|35|p|
Savo Milošević|35|p|
Lionel Messi|99|p|Messi
Diego Maradona|95|p|Maradona
Pelé|95|p|
Zinedine Zidane|95|p|Zidane;Zizou
Ronaldinho|90|p|
Kaká|80|p|
Rivaldo|70|p|
Luís Figo|75|p|Figo
Roberto Baggio|75|p|Baggio
Paolo Maldini|80|p|Maldini
Franco Baresi|55|p|
Alessandro Del Piero|70|p|Del Piero
Francesco Totti|70|p|Totti
Andrea Pirlo|75|p|Pirlo
Fabio Cannavaro|65|p|
Gianluigi Buffon|75|p|Buffon;Gigi Buffon
Filippo Inzaghi|60|p|Pippo Inzaghi
Christian Vieri|55|p|Bobo Vieri
Andriy Shevchenko|70|p|Shevchenko
Marco van Basten|70|p|Van Basten
Frank Rijkaard|55|p|
Johan Cruyff|80|p|Cruyff
Patrick Kluivert|60|p|
Edgar Davids|65|p|
Clarence Seedorf|60|p|
Arjen Robben|75|p|Robben
Michael Ballack|65|p|Ballack
Oliver Kahn|65|p|
Jürgen Klinsmann|75|p|Klinsmann
Lothar Matthäus|65|p|Matthäus
Rudi Völler|50|p|
Karl-Heinz Rummenigge|50|p|
Philipp Lahm|60|p|
Bastian Schweinsteiger|65|p|Schweinsteiger
Manuel Neuer|70|p|
Toni Kroos|75|p|
Mesut Özil|75|p|Özil
Luka Modrić|85|p|Modrić
Sergio Ramos|80|p|
Iker Casillas|70|p|
Xavi|75|p|Xavi Hernández
Andrés Iniesta|80|p|Iniesta
Carles Puyol|65|p|Puyol
Fernando Torres|85|p|Torres;El Niño
Raúl|65|p|
Fernando Hierro|45|p|
Gabriel Batistuta|65|p|Batistuta;Batigol
Hernán Crespo|55|p|
Juan Sebastián Verón|55|p|Verón
Romário|65|p|
Bebeto|50|p|
Cafu|65|p|
Roberto Carlos|75|p|
Neymar|85|p|
Karim Benzema|80|p|Benzema
Antoine Griezmann|75|p|Griezmann
Michel Platini|60|p|Platini
Just Fontaine|30|p|
Jean-Pierre Papin|45|p|
David Trezeguet|50|p|
Robert Lewandowski|85|p|Lewandowski
Zlatan Ibrahimović|88|p|Zlatan
Henrik Larsson|70|p|
Erling Haaland|95|p|Haaland
Luis Suárez|88|p|
Edinson Cavani|65|p|
Diego Forlán|60|p|Forlán
George Weah|55|p|
Samuel Eto'o|70|p|Eto'o
Roger Milla|50|p|
Gheorghe Hagi|55|p|
Rui Costa|50|p|
Deco|45|p|
Bruno Fernandes|85|p|Bruno
Bernardo Silva|80|p|
Rúben Dias|70|p|
Virgil van Dijk|90|p|Van Dijk
Alisson|75|p|Alisson Becker
Ederson|70|p|
Eden Hazard|88|p|Hazard
Vincent Kompany|80|p|Kompany
Yaya Touré|80|p|
David Silva|80|p|
Fernandinho|65|p|
Nemanja Vidić|75|p|Vidić
Patrice Evra|70|p|Evra
Edwin van der Sar|75|p|Van der Sar
Dimitar Berbatov|70|p|Berbatov
Park Ji-sung|65|p|
Michael Essien|65|p|Essien
Petr Čech|80|p|Čech
Ricardo Carvalho|55|p|
Claude Makélélé|65|p|Makélélé
Damien Duff|60|p|
Juan Mata|65|p|
Cesc Fàbregas|78|p|Fàbregas;Cesc
Diego Costa|70|p|
Ramires|40|p|
Branislav Ivanović|55|p|Ivanović
César Azpilicueta|60|p|Azpilicueta;Azpi
Willian|55|p|
Alexis Sánchez|65|p|
Santi Cazorla|60|p|Cazorla
Pierre-Emerick Aubameyang|70|p|Aubameyang
Alexandre Lacazette|55|p|
Martin Ødegaard|80|p|Ødegaard
Gabriel Jesus|65|p|
William Saliba|70|p|Saliba
Luis Díaz|65|p|
Roberto Firmino|75|p|Firmino;Bobby Firmino
Fabinho|55|p|
Andy Robertson|75|p|Robbo
Philippe Coutinho|70|p|Coutinho
Pepe Reina|55|p|
Daniel Agger|45|p|
Martin Škrtel|45|p|
James Milner|70|p|Milner
Georginio Wijnaldum|60|p|Wijnaldum;Gini Wijnaldum
Denis Law|65|p|The King
Billy Bremner|55|p|
Ally McCoist|65|p|Coisty
Mo Johnston|35|p|
John Collins|40|p|
Paul Lambert|50|p|
Darren Fletcher|50|p|
Scott Brown|50|p|
John McGinn|55|p|
Scott McTominay|70|p|McTominay
Kieran Tierney|50|p|
Barry Ferguson|45|p|
Davie Cooper|35|p|
Jim Baxter|35|p|
Danny McGrain|35|p|
Kenny Miller|40|p|
James McFadden|45|p|
Steven Naismith|35|p|
Charlie Adam|45|p|
Leigh Griffiths|40|p|
Kris Boyd|35|p|
Lubo Moravčík|30|p|
Brian Laudrup|50|p|
Jock Stein|60|m|
Tommy Burns|35|p|
Martin O'Neill|70|m|
Neil Lennon|55|m|
Ange Postecoglou|65|m|Ange
John Toshack|45|p|
John Charles|45|p|
Aaron Ramsey|60|p|
George Best|90|p|Bestie
Pat Jennings|50|p|
Norman Whiteside|45|p|
David Healy|40|p|
Shay Given|55|p|
Bryan Robson|78|p|Captain Marvel
Howard Kendall|45|m|
Howard Wilkinson|45|m|Sergeant Wilko
Joe Kinnear|40|m|
Ron Atkinson|60|m|Big Ron
David Moyes|75|m|Moyes
Tony Pulis|60|m|
Neil Warnock|60|m|
Alan Pardew|55|m|
Roberto Martínez|60|m|
Mauricio Pochettino|75|m|Poch;Pochettino
Erik ten Hag|70|m|Ten Hag
Louis van Gaal|70|m|Van Gaal
Unai Emery|70|m|Emery
Eddie Howe|70|m|
Sean Dyche|65|m|
Marco Silva|50|m|
Nuno Espírito Santo|55|m|Nuno
Graham Potter|55|m|
Ralph Hasenhüttl|45|m|
Avram Grant|50|m|
André Villas-Boas|55|m|AVB
Maurizio Sarri|60|m|
Christian Gross|30|m|
Jacques Santini|20|m|
Martin Jol|40|m|
Juande Ramos|30|m|
Bruce Rioch|35|m|
Stewart Houston|20|m|
Steve Coppell|45|m|
Dave Bassett|40|m|Harry Bassett
Bobby Gould|30|m|
Lawrie McMenemy|30|m|
Jim Smith|35|m|The Bald Eagle
Peter Taylor|30|m|
Lee Carsley|45|m|
Joe Mercer|30|m|
Ronnie Moran|25|m|
Phil Thompson|50|p|
Sammy Lee|35|p|
Andoni Iraola|50|m|Iraola
Enzo Maresca|55|m|
Rúben Amorim|65|m|Amorim
Thomas Frank|55|m|
Oliver Glasner|50|m|
Luis Enrique|70|m|
Diego Simeone|70|m|Simeone
Jupp Heynckes|40|m|
Ottmar Hitzfeld|35|m|
Hansi Flick|55|m|
Luis de la Fuente|45|m|
Sepp Herberger|20|m|
Vittorio Pozzo|20|m|
Vicente Feola|15|m|
Tite|35|m|
Mick McCarthy|50|m|
Otto Rehhagel|35|m|
Rinus Michels|35|m|
Dick Advocaat|40|m|
Gerry Francis|35|m|
Ray Harford|25|m|
Roy McFarland|20|p|
Mark Lawrenson|50|p|Lawro
Alan Hansen|70|p|
Bruce Grobbelaar|65|p|Grobbelaar
Ray Clemence|55|p|
Kevin Moran|25|p|
Norman Hunter|45|p|Bites Yer Legs
Jimmy Greaves|70|p|Greavsie
Stanley Matthews|60|p|Sir Stanley Matthews
Tom Finney|50|p|Sir Tom Finney
Emlyn Hughes|50|p|Crazy Horse
Trevor Francis|50|p|
Glenn Helder|15|p|
Jimmy Bullard|35|p|
Adel Taarabt|30|p|
Hatem Ben Arfa|45|p|
Joey Barton|50|p|
Nicky Summerbee|25|p|
Danny Murphy|50|p|
Gary Cahill|60|p|
Chris Smalling|55|p|
Phil Jones|50|p|
Ashley Young|60|p|
Danny Rose|45|p|
Kyle Naughton|20|p|
`

const people = []
const seen = new Set()
for (const line of RAW.split('\n').map(l => l.trim()).filter(Boolean)) {
  const [name, fame, k, al = '', idOverride] = line.split('|')
  const id = idOverride || slug(name)
  if (seen.has(id))
    throw new Error(`duplicate id ${id}`)
  seen.add(id)
  people.push({
    id,
    name,
    aliases: al ? al.split(';').map(s => s.trim()).filter(Boolean) : [],
    kind: k === 'm' ? 'manager' : 'player',
    fame: Number(fame),
  })
}

// ---------- questions ----------
// answers: "id share, id share, ..."
function A(s) {
  return s.trim().split(/\s*,\s*/).map((p) => {
    const [person, share] = p.split(/\s+/)
    return { person, share: Number(share) }
  })
}

const W = 'https://en.wikipedia.org/wiki/'
const Q = [
  {
    id: 'pl-golden-boot-pre-2010',
    prompt: 'Name a player who won the Premier League Golden Boot before 2010',
    topic: 'premier-league',
    answerType: 'player',
    difficulty: 'easy',
    answers: A(`alan-shearer 0.30, thierry-henry 0.17, andy-cole 0.06, michael-owen 0.05, ruud-van-nistelrooy 0.05,
      didier-drogba 0.04, cristiano-ronaldo 0.04, teddy-sheringham 0.02, jimmy-floyd-hasselbaink 0.02,
      kevin-phillips 0.015, nicolas-anelka 0.015, dwight-yorke 0.01, chris-sutton 0.008, dion-dublin 0.007`),
    sources: [`${W}Premier_League_Golden_Boot`],
    notes: 'Seasons 1992–93 to 2008–09. Shared awards (1997–98: Sutton, Dublin, Owen; 1998–99: Owen, Yorke, Hasselbaink) count for every winner.',
  },
  {
    id: 'euro-96-semi-final-england',
    prompt: 'Name a player who played for England in the Euro 96 semi-final against Germany',
    topic: 'england',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`paul-gascoigne 0.15, alan-shearer 0.15, gareth-southgate 0.12, tony-adams 0.07, david-seaman 0.06,
      stuart-pearce 0.06, teddy-sheringham 0.06, david-platt 0.03, paul-ince 0.03, steve-mcmanaman 0.03, darren-anderton 0.02`),
    sources: [`${W}UEFA_Euro_1996_knockout_stage`, 'https://www.uefa.com/uefaeuro/match/52916--germany-vs-england/postmatch/report/', 'https://www.fourfourtwo.com/features/euro-96-complete-history-england-germany-semi-final-penalty-shootout-alan-shearer-gareth-southgate'],
    notes: 'The starting XI only: Venables made no substitutions. Gary Neville was suspended; Barmby, Fowler, Campbell and the rest stayed on the bench.',
  },
  {
    id: 'cl-final-scorer-english-club',
    prompt: 'Name a player who scored for an English club in a Champions League final (1993–2026, not shoot-outs)',
    topic: 'european-nights',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`steven-gerrard 0.12, ole-gunnar-solskjaer 0.12, teddy-sheringham 0.10, didier-drogba 0.08,
      cristiano-ronaldo 0.06, frank-lampard 0.05, xabi-alonso 0.04, mohamed-salah 0.04, divock-origi 0.04,
      kai-havertz 0.04, wayne-rooney 0.03, sadio-mane 0.03, rodri 0.03, vladimir-smicer 0.02, sol-campbell 0.02, dirk-kuyt 0.01`),
    sources: [`${W}List_of_European_Cup_and_UEFA_Champions_League_finals`, `${W}1999_UEFA_Champions_League_final`, `${W}2005_UEFA_Champions_League_final`, `${W}2006_UEFA_Champions_League_final`, `${W}2007_UEFA_Champions_League_final`, `${W}2008_UEFA_Champions_League_final`, `${W}2009_UEFA_Champions_League_final`, `${W}2011_UEFA_Champions_League_final`, `${W}2012_UEFA_Champions_League_final`, `${W}2018_UEFA_Champions_League_final`, `${W}2019_UEFA_Champions_League_final`, `${W}2021_UEFA_Champions_League_final`, `${W}2022_UEFA_Champions_League_final`, `${W}2023_UEFA_Champions_League_final`, `${W}2026_UEFA_Champions_League_final`],
    notes: 'Finals with English clubs: 1999, 2005, 2006, 2007, 2008, 2009, 2011, 2012, 2018, 2019, 2021, 2022, 2023, 2026. No English goals in 2009 or 2022. Havertz scored in 2021 (Chelsea) and 2026 (Arsenal). Alonso scored the rebound from his saved penalty in 2005. Pre-1993 European Cup finals are excluded.',
  },
  {
    id: 'fa-cup-winning-manager-1990-2010',
    prompt: 'Name a manager who won the FA Cup between 1990 and 2010',
    topic: 'managers',
    answerType: 'manager',
    difficulty: 'medium',
    answers: A(`alex-ferguson 0.30, arsene-wenger 0.15, jose-mourinho 0.06, rafael-benitez 0.05, harry-redknapp 0.05,
      carlo-ancelotti 0.03, gerard-houllier 0.03, ruud-gullit 0.03, guus-hiddink 0.02, gianluca-vialli 0.02,
      george-graham 0.02, terry-venables 0.01, graeme-souness 0.01, joe-royle 0.01`),
    sources: [`${W}List_of_FA_Cup_winning_managers`, `${W}List_of_FA_Cup_finals`],
    notes: 'Finals 1990 to 2010 inclusive.',
  },
  {
    id: 'lisbon-lions-1967',
    prompt: 'Name a Celtic player who played in the 1967 European Cup final (a Lisbon Lion)',
    topic: 'cult-heroes',
    answerType: 'player',
    difficulty: 'hard',
    answers: A(`billy-mcneill 0.18, jimmy-johnstone 0.18, tommy-gemmell 0.08, bobby-lennox 0.05, bobby-murdoch 0.03,
      stevie-chalmers 0.03, ronnie-simpson 0.02, jim-craig 0.02, bertie-auld 0.02, john-clark 0.01, willie-wallace 0.01`),
    sources: [`${W}Lisbon_Lions`],
    notes: 'The eleven who played; no substitutes were allowed. Jock Stein was the manager and is not a valid answer to this player question.',
  },
  {
    id: 'pl-title-winning-manager',
    prompt: 'Name a manager who won the Premier League (up to and including 2025–26)',
    topic: 'managers',
    answerType: 'manager',
    difficulty: 'easy',
    answers: A(`alex-ferguson 0.30, arsene-wenger 0.12, jose-mourinho 0.10, pep-guardiola 0.10, jurgen-klopp 0.07,
      claudio-ranieri 0.03, mikel-arteta 0.03, kenny-dalglish 0.02, arne-slot 0.02, carlo-ancelotti 0.015,
      roberto-mancini 0.015, antonio-conte 0.01, manuel-pellegrini 0.008`),
    sources: [`${W}List_of_English_football_championship_winning_managers`, `${W}List_of_Premier_League_managers`],
    notes: 'Thirteen managers, 1992–93 to 2025–26 (Slot 2024–25, Arteta 2025–26 per the source as fetched).',
  },
  {
    id: 'man-utd-1999-cl-final',
    prompt: 'Name a Manchester United player who played in the 1999 Champions League final',
    topic: 'european-nights',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`david-beckham 0.12, ole-gunnar-solskjaer 0.12, teddy-sheringham 0.08, peter-schmeichel 0.08, gary-neville 0.06,
      ryan-giggs 0.06, andy-cole 0.05, jaap-stam 0.04, dwight-yorke 0.04, denis-irwin 0.03, nicky-butt 0.02,
      ronny-johnsen 0.01, jesper-blomqvist 0.01`),
    sources: [`${W}1999_UEFA_Champions_League_final`],
    notes: 'Starting XI plus the two substitutes used (Sheringham, Solskjær). Keane and Scholes were suspended and are wrong.',
  },
  {
    id: 'england-world-cup-scorer-1990-2006',
    prompt: 'Name a player who scored for England at a World Cup between 1990 and 2006',
    topic: 'world-cups',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`gary-lineker 0.15, michael-owen 0.15, david-beckham 0.12, alan-shearer 0.07, david-platt 0.06,
      steven-gerrard 0.04, joe-cole 0.04, peter-crouch 0.02, paul-scholes 0.02, sol-campbell 0.015,
      darren-anderton 0.01, rio-ferdinand 0.01, emile-heskey 0.01, mark-wright 0.005`),
    sources: [`${W}England_at_the_FIFA_World_Cup`],
    notes: 'Tournaments 1990, 1998, 2002 and 2006 (England did not qualify in 1994). Goals in matches only, not shoot-outs; the 2006 Paraguay own goal is excluded.',
  },
  {
    id: 'pfa-players-player-1990s',
    prompt: 'Name a winner of the PFA Players\' Player of the Year award in the 1990s (1990–1999)',
    topic: '90s-football',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`alan-shearer 0.25, eric-cantona 0.20, dennis-bergkamp 0.10, david-ginola 0.05, david-platt 0.03,
      mark-hughes 0.03, les-ferdinand 0.03, paul-mcgrath 0.02, gary-pallister 0.01`),
    sources: [`${W}PFA_Players%27_Player_of_the_Year`],
    notes: 'Awards presented 1990 (Platt) to 1999 (Ginola). Shearer won twice (1995, 1997).',
  },
  {
    id: 'wimbledon-1988-fa-cup-final',
    prompt: 'Name a Wimbledon player who played in the 1988 FA Cup final win over Liverpool',
    topic: 'cult-heroes',
    answerType: 'player',
    difficulty: 'hard',
    answers: A(`vinnie-jones 0.30, john-fashanu 0.12, dave-beasant 0.10, dennis-wise 0.10, lawrie-sanchez 0.08,
      terry-phelan 0.02, alan-cork 0.02, john-scales 0.01, terry-gibson 0.008, clive-goodyear 0.005,
      eric-young 0.005, andy-thorn 0.005, laurie-cunningham 0.005`),
    sources: [`${W}1988_FA_Cup_final`],
    notes: 'Starting XI plus both substitutes used (Scales, Cunningham). Manager Bobby Gould is not a valid answer.',
  },
  {
    id: 'pl-100-goals-by-2024',
    prompt: 'Name a player who had scored 100 Premier League goals by the end of the 2023–24 season',
    topic: 'premier-league',
    answerType: 'player',
    difficulty: 'easy',
    answers: A(`alan-shearer 0.20, harry-kane 0.10, wayne-rooney 0.10, thierry-henry 0.06, sergio-aguero 0.04,
      mohamed-salah 0.04, frank-lampard 0.03, andy-cole 0.02, robbie-fowler 0.02, jamie-vardy 0.02,
      cristiano-ronaldo 0.02, jermain-defoe 0.015, michael-owen 0.015, steven-gerrard 0.015, les-ferdinand 0.01,
      teddy-sheringham 0.01, robin-van-persie 0.01, son-heung-min 0.01, ian-wright 0.01, didier-drogba 0.01,
      jimmy-floyd-hasselbaink 0.008, raheem-sterling 0.008, matt-le-tissier 0.008, robbie-keane 0.006,
      peter-crouch 0.006, nicolas-anelka 0.005, dwight-yorke 0.005, romelu-lukaku 0.005, sadio-mane 0.005,
      ryan-giggs 0.005, paul-scholes 0.005, emile-heskey 0.004, dion-dublin 0.003, darren-bent 0.003`),
    sources: [`${W}Premier_League_100_Club`],
    notes: '34 players. Erling Haaland reached 100 in December 2025 and is excluded by the cutoff.',
  },
  {
    id: 'world-cup-winning-manager-1966-2022',
    prompt: 'Name a manager who won the World Cup between 1966 and 2022',
    topic: 'managers',
    answerType: 'manager',
    difficulty: 'medium',
    answers: A(`alf-ramsey 0.17, didier-deschamps 0.08, franz-beckenbauer 0.06, joachim-low 0.05, lionel-scaloni 0.05,
      luiz-felipe-scolari 0.04, marcello-lippi 0.04, vicente-del-bosque 0.04, mario-zagallo 0.02, carlos-bilardo 0.02,
      helmut-schon 0.01, cesar-luis-menotti 0.01, enzo-bearzot 0.01, carlos-alberto-parreira 0.01, aime-jacquet 0.01`),
    sources: [`${W}List_of_FIFA_World_Cup_winning_managers`],
    notes: 'Tournaments 1966 to 2022 inclusive. The 2026 winner (Luis de la Fuente) is outside the cutoff.',
  },
  {
    id: 'liverpool-2005-cl-final',
    prompt: 'Name a Liverpool player who played in the 2005 Champions League final in Istanbul',
    topic: 'european-nights',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`steven-gerrard 0.25, jamie-carragher 0.10, jerzy-dudek 0.07, xabi-alonso 0.06, dietmar-hamann 0.04,
      vladimir-smicer 0.04, sami-hyypia 0.03, djimi-traore 0.02, luis-garcia 0.02, john-arne-riise 0.02,
      harry-kewell 0.02, milan-baros 0.02, djibril-cisse 0.02, steve-finnan 0.01`),
    sources: [`${W}2005_UEFA_Champions_League_final`],
    notes: 'Starting XI plus the three substitutes used (Šmicer, Hamann, Cissé).',
  },
  {
    id: 'pfa-young-player-1990s',
    prompt: 'Name a winner of the PFA Young Player of the Year award in the 1990s (1990–1999)',
    topic: '90s-football',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`ryan-giggs 0.20, michael-owen 0.15, david-beckham 0.12, robbie-fowler 0.06, nicolas-anelka 0.04,
      matt-le-tissier 0.03, andy-cole 0.03, lee-sharpe 0.02`),
    sources: [`${W}PFA_Young_Player_of_the_Year`],
    notes: 'Awards presented 1990 (Le Tissier, for 1989–90) to 1999 (Anelka). Harry Kewell (2000) is outside the cutoff.',
  },
  {
    id: 'england-sent-off-before-2024',
    prompt: 'Name a man who was sent off playing for England before 2024',
    topic: 'england',
    answerType: 'player',
    difficulty: 'hard',
    answers: A(`david-beckham 0.30, wayne-rooney 0.15, ray-wilkins 0.02, paul-scholes 0.02, alan-smith 0.02,
      harry-maguire 0.02, alan-mullery 0.02, steven-gerrard 0.01, raheem-sterling 0.01, kyle-walker 0.01,
      paul-ince 0.01, david-batty 0.01, robert-green 0.005, reece-james 0.005, john-stones 0.005, luke-shaw 0.005,
      alan-ball 0.005, trevor-cherry 0.003`),
    sources: ['https://www.englandstats.com/cards.php'],
    notes: 'Men\'s senior team, 1968 (Mullery) to 2023 (Shaw). Second yellows count. Later dismissals (Quansah, Anderson, 2026) are outside the cutoff.',
  },
  {
    id: 'permanent-england-manager',
    prompt: 'Name a man appointed permanent England manager before 2026',
    topic: 'england',
    answerType: 'manager',
    difficulty: 'easy',
    answers: A(`gareth-southgate 0.20, alf-ramsey 0.08, sven-goran-eriksson 0.08, fabio-capello 0.07, thomas-tuchel 0.06,
      bobby-robson 0.05, roy-hodgson 0.05, terry-venables 0.04, steve-mcclaren 0.04, sam-allardyce 0.04,
      graham-taylor 0.03, glenn-hoddle 0.03, kevin-keegan 0.03, don-revie 0.01, ron-greenwood 0.005, walter-winterbottom 0.005`),
    sources: [`${W}England_national_football_team_manager`],
    notes: 'Permanent managers only. Caretakers (Mercer, Wilkinson, Peter Taylor, Pearce, Carsley) are wrong; Southgate counts because he was made permanent.',
  },
  {
    id: 'world-cup-top-scorer-1966-2022',
    prompt: 'Name a player who was top scorer (including joint) at a World Cup between 1966 and 2022',
    topic: 'world-cups',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`gary-lineker 0.20, harry-kane 0.15, ronaldo-nazario 0.12, kylian-mbappe 0.06, miroslav-klose 0.05,
      salvatore-schillaci 0.04, thomas-muller 0.03, james-rodriguez 0.03, eusebio 0.02, gerd-muller 0.02,
      paolo-rossi 0.02, hristo-stoichkov 0.02, davor-suker 0.02, mario-kempes 0.01, oleg-salenko 0.01,
      david-villa 0.01, wesley-sneijder 0.01, grzegorz-lato 0.003`),
    sources: [`${W}FIFA_World_Cup_Golden_Boot`],
    notes: 'Joint top scorers count: 1994 (Salenko, Stoichkov) and 2010 (Thomas Müller won the award on assists; Villa and Sneijder also scored five). Mbappé 2022 counts; 2026 is outside the cutoff.',
  },
  {
    id: 'arsenal-invincibles-2003-04',
    prompt: 'Name a player who made a Premier League appearance for Arsenal in the 2003–04 Invincibles season',
    topic: 'premier-league',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`thierry-henry 0.25, patrick-vieira 0.10, dennis-bergkamp 0.08, robert-pires 0.05, sol-campbell 0.05,
      ashley-cole 0.05, jens-lehmann 0.05, freddie-ljungberg 0.04, lauren 0.02, kolo-toure 0.02, gilberto-silva 0.02,
      ray-parlour 0.02, edu 0.01, martin-keown 0.01, sylvain-wiltord 0.01, nwankwo-kanu 0.01, jose-antonio-reyes 0.01,
      pascal-cygan 0.005, gael-clichy 0.005, jeremie-aliadiere 0.002, david-bentley 0.002, justin-hoyte 0.001`),
    sources: [`${W}2003%E2%80%9304_Arsenal_F.C._season`],
    notes: '22 players with at least one league appearance (starts or substitute). Stuart Taylor, Graham Stack and others with no league games are wrong.',
  },
  {
    id: 'leicester-2015-16-title',
    prompt: 'Name a player who made a Premier League appearance for Leicester in their 2015–16 title season',
    topic: 'cult-heroes',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`jamie-vardy 0.30, riyad-mahrez 0.12, ngolo-kante 0.10, kasper-schmeichel 0.05, wes-morgan 0.03,
      robert-huth 0.03, danny-drinkwater 0.03, marc-albrighton 0.02, shinji-okazaki 0.02, christian-fuchs 0.02,
      danny-simpson 0.01, leonardo-ulloa 0.01, andy-king 0.01, jeffrey-schlupp 0.01, demarai-gray 0.005,
      nathan-dyer 0.005, gokhan-inler 0.003, ritchie-de-laet 0.002, andrej-kramaric 0.002, marcin-wasilewski 0.002,
      daniel-amartey 0.001, yohan-benalouane 0.001, joe-dodoo 0.001`),
    sources: [`${W}2015%E2%80%9316_Leicester_City_F.C._season`, `${W}Joe_Dodoo`],
    notes: '23 players with at least one league appearance. Ben Chilwell, Mark Schwarzer, Ben Hamer, Tom Lawrence, Matty James, Dean Hammond and Liam Moore made none.',
  },
  {
    id: 'scotland-manager-1986-2025',
    prompt: 'Name a permanent Scotland manager appointed between 1986 and 2025',
    topic: 'managers',
    answerType: 'manager',
    difficulty: 'hard',
    answers: A(`steve-clarke 0.20, gordon-strachan 0.10, craig-brown 0.06, walter-smith 0.06, alex-mcleish 0.06,
      berti-vogts 0.05, craig-levein 0.04, andy-roxburgh 0.03, george-burley 0.03`),
    sources: [`${W}Scotland_national_football_team_manager`],
    notes: 'Roxburgh (1986) to Clarke (2019). Interim/caretakers (Ferguson 1985–86, Burns, Stark, Mackay) are wrong. Any appointment from 2026 is outside the cutoff.',
  },
  {
    id: 'england-1966-world-cup-final',
    prompt: 'Name a player in England\'s team for the 1966 World Cup final',
    topic: 'world-cups',
    answerType: 'player',
    difficulty: 'easy',
    answers: A(`bobby-moore 0.20, geoff-hurst 0.17, bobby-charlton 0.10, gordon-banks 0.06, nobby-stiles 0.06,
      jack-charlton 0.05, alan-ball 0.04, martin-peters 0.04, george-cohen 0.02, roger-hunt 0.02, ray-wilson 0.01`),
    sources: [`${W}1966_FIFA_World_Cup_final`],
    notes: 'The eleven who played; no substitutes were permitted. Jimmy Greaves was injured and did not play.',
  },
  {
    id: 'european-cup-winning-manager-english-club',
    prompt: 'Name a manager who won the European Cup or Champions League with an English club',
    topic: 'european-nights',
    answerType: 'manager',
    difficulty: 'medium',
    answers: A(`alex-ferguson 0.30, jurgen-klopp 0.10, brian-clough 0.08, pep-guardiola 0.08, bob-paisley 0.06,
      rafael-benitez 0.05, matt-busby 0.04, thomas-tuchel 0.04, roberto-di-matteo 0.03, joe-fagan 0.01, tony-barton 0.005`),
    sources: [`${W}List_of_European_Cup_and_UEFA_Champions_League_winning_managers`, `${W}List_of_European_Cup_and_UEFA_Champions_League_finals`],
    notes: 'All English winners from 1968 to 2023; no English club won in 2024, 2025 or 2026 (Arsenal lost the 2026 final). Closed only as of the 2025–26 season; review if an English club wins a later final.',
  },
  {
    id: 'liverpool-permanent-manager-1959-2025',
    prompt: 'Name a permanent Liverpool manager appointed between 1959 and 2025',
    topic: 'managers',
    answerType: 'manager',
    difficulty: 'medium',
    answers: A(`jurgen-klopp 0.30, bill-shankly 0.08, kenny-dalglish 0.08, rafael-benitez 0.08, arne-slot 0.08,
      bob-paisley 0.05, brendan-rodgers 0.04, graeme-souness 0.03, gerard-houllier 0.03, roy-hodgson 0.03,
      roy-evans 0.02, joe-fagan 0.01`),
    sources: [`${W}List_of_Liverpool_F.C._managers`],
    notes: 'Shankly (1959) to Slot (2024). Caretakers (Moran, Thompson, Lee) are wrong; the 2026 appointment is outside the cutoff.',
  },
  {
    id: 'pfa-players-player-2000s',
    prompt: 'Name a winner of the PFA Players\' Player of the Year award between 2000 and 2009',
    topic: 'premier-league',
    answerType: 'player',
    difficulty: 'medium',
    answers: A(`cristiano-ronaldo 0.20, thierry-henry 0.15, steven-gerrard 0.10, roy-keane 0.08, ryan-giggs 0.06,
      john-terry 0.05, ruud-van-nistelrooy 0.04, teddy-sheringham 0.03`),
    sources: [`${W}PFA_Players%27_Player_of_the_Year`],
    notes: 'Awards presented 2000 (Keane) to 2009 (Giggs). Henry and Ronaldo won twice each.',
  },
  {
    id: 'blackburn-1994-95-title',
    prompt: 'Name a player who made a Premier League appearance for Blackburn in their 1994–95 title season',
    topic: '90s-football',
    answerType: 'player',
    difficulty: 'hard',
    answers: A(`alan-shearer 0.35, chris-sutton 0.08, graeme-le-saux 0.04, colin-hendry 0.04, tim-flowers 0.04,
      tim-sherwood 0.04, david-batty 0.03, stuart-ripley 0.02, henning-berg 0.02, jason-wilcox 0.02,
      kevin-gallacher 0.01, mike-newell 0.01, paul-warhurst 0.005, ian-pearce 0.005, mark-atkins 0.003,
      robbie-slater 0.003, tony-gale 0.003, jeff-kenna 0.003, alan-wright 0.003, bobby-mimms 0.002, richard-witschge 0.001`),
    sources: [`${W}1994%E2%80%9395_Blackburn_Rovers_F.C._season`, 'https://www.statscrew.com/worldfootball/roster/t-BLARO297/y-1994'],
    notes: '21 players with at least one league appearance. Shay Given, Lee Makel, Nicky Marker, Richard Brown, Andy Morrison and Peter Thorne made none. Manager Kenny Dalglish is wrong.',
  },
]

const MATCHDAYS = [
  ['pl-golden-boot-pre-2010', 'euro-96-semi-final-england', 'cl-final-scorer-english-club', 'fa-cup-winning-manager-1990-2010', 'lisbon-lions-1967'],
  ['pl-title-winning-manager', 'man-utd-1999-cl-final', 'england-world-cup-scorer-1990-2006', 'pfa-players-player-1990s', 'wimbledon-1988-fa-cup-final'],
  ['pl-100-goals-by-2024', 'world-cup-winning-manager-1966-2022', 'liverpool-2005-cl-final', 'pfa-young-player-1990s', 'england-sent-off-before-2024'],
  ['permanent-england-manager', 'world-cup-top-scorer-1966-2022', 'arsenal-invincibles-2003-04', 'leicester-2015-16-title', 'scotland-manager-1986-2025'],
  ['england-1966-world-cup-final', 'european-cup-winning-manager-english-club', 'liverpool-permanent-manager-1959-2025', 'pfa-players-player-2000s', 'blackburn-1994-95-title'],
]

for (const q of Q) {
  for (const a of q.answers) a.share = Math.round(a.share * 1000) / 1000
}

fs.mkdirSync(OUT, { recursive: true })
const write = (f, o) => fs.writeFileSync(path.join(OUT, f), `${JSON.stringify(o, null, 2)}\n`)
write('people.json', { note: 'Fame values are estimates by the content author.', people })
write('questions.json', { note: 'Shares are estimates by the content author, not measured.', questions: Q })
write('matchdays.json', { matchdays: MATCHDAYS.map((questions, i) => ({ slot: i + 1, questions })) })
console.log('people', people.length, 'questions', Q.length)
