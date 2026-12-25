/**
 * Every town that can go on a jar, with roughly where it is, to a tenth of a degree. That is only for working out which
 * piece of a family has got the furthest. Nobody's phone is ever asked where it is.
 */
export const PLACES = `
Aberdeen 57.1 -2.1|Aberystwyth 52.4 -4.1|Armagh 54.3 -6.7|Ayr 55.5 -4.6|Bangor 53.2 -4.1|Barnsley 53.6 -1.5|Barrow 54.1 -3.2|Basingstoke 51.3 -1.1|Bath 51.4 -2.4|Bedford 52.1 -0.5
Belfast 54.6 -5.9|Berwick 55.8 -2.0|Birmingham 52.5 -1.9|Blackburn 53.7 -2.5|Blackpool 53.8 -3.1|Bolton 53.6 -2.4|Bournemouth 50.7 -1.9|Bradford 53.8 -1.8|Brighton 50.8 -0.1|Bristol 51.5 -2.6
Burnley 53.8 -2.2|Bury 53.6 -2.3|Cambridge 52.2 0.1|Canterbury 51.3 1.1|Cardiff 51.5 -3.2|Carlisle 54.9 -2.9|Carmarthen 51.9 -4.3|Chelmsford 51.7 0.5|Cheltenham 51.9 -2.1|Chester 53.2 -2.9
Chesterfield 53.2 -1.4|Chichester 50.8 -0.8|Colchester 51.9 0.9|Coventry 52.4 -1.5|Crawley 51.1 -0.2|Crewe 53.1 -2.4|Croydon 51.4 -0.1|Darlington 54.5 -1.6|Derby 52.9 -1.5|Derry 55.0 -7.3
Doncaster 53.5 -1.1|Dorchester 50.7 -2.4|Dover 51.1 1.3|Dudley 52.5 -2.1|Dumfries 55.1 -3.6|Dundee 56.5 -3.0|Durham 54.8 -1.6|Eastbourne 50.8 0.3|Edinburgh 56.0 -3.2|Elgin 57.6 -3.3
Exeter 50.7 -3.5|Falmouth 50.2 -5.1|Fort William 56.8 -5.1|Gateshead 55.0 -1.6|Glasgow 55.9 -4.3|Gloucester 51.9 -2.2|Grimsby 53.6 -0.1|Guildford 51.2 -0.6|Halifax 53.7 -1.9|Harrogate 54.0 -1.5
Hastings 50.9 0.6|Hereford 52.1 -2.7|Huddersfield 53.6 -1.8|Hull 53.7 -0.3|Inverness 57.5 -4.2|Ipswich 52.1 1.2|Kendal 54.3 -2.7|Kettering 52.4 -0.7|Kirkwall 59.0 -3.0|Lancaster 54.0 -2.8
Leeds 53.8 -1.5|Leicester 52.6 -1.1|Lerwick 60.2 -1.1|Lincoln 53.2 -0.5|Liverpool 53.4 -3.0|Llandudno 53.3 -3.8|London 51.5 -0.1|Loughborough 52.8 -1.2|Lowestoft 52.5 1.8|Ludlow 52.4 -2.7
Luton 51.9 -0.4|Maidstone 51.3 0.5|Manchester 53.5 -2.2|Mansfield 53.1 -1.2|Margate 51.4 1.4|Middlesbrough 54.6 -1.2|Milton Keynes 52.0 -0.8|Newcastle 55.0 -1.6|Newport 51.6 -3.0|Newquay 50.4 -5.1
Northampton 52.2 -0.9|Norwich 52.6 1.3|Nottingham 53.0 -1.2|Nuneaton 52.5 -1.5|Oban 56.4 -5.5|Oldham 53.5 -2.1|Omagh 54.6 -7.3|Oxford 51.8 -1.3|Paisley 55.8 -4.4|Penzance 50.1 -5.5
Perth 56.4 -3.4|Peterborough 52.6 -0.2|Plymouth 50.4 -4.1|Poole 50.7 -2.0|Portsmouth 50.8 -1.1|Preston 53.8 -2.7|Reading 51.5 -1.0|Rochdale 53.6 -2.2|Romsey 51.0 -1.5|Rotherham 53.4 -1.4
Salford 53.5 -2.3|Salisbury 51.1 -1.8|Scarborough 54.3 -0.4|Sheffield 53.4 -1.5|Shrewsbury 52.7 -2.8|Skegness 53.1 0.3|Slough 51.5 -0.6|Southampton 50.9 -1.4|Southend 51.5 0.7|St Albans 51.8 -0.3
St Andrews 56.3 -2.8|St Davids 51.9 -5.3|Stafford 52.8 -2.1|Stevenage 51.9 -0.2|Stirling 56.1 -3.9|Stockport 53.4 -2.2|Stoke 53.0 -2.2|Stornoway 58.2 -6.4|Sunderland 54.9 -1.4|Swansea 51.6 -3.9
Swindon 51.6 -1.8|Taunton 51.0 -3.1|Telford 52.7 -2.4|Torquay 50.5 -3.5|Truro 50.3 -5.1|Tunbridge Wells 51.1 0.3|Wakefield 53.7 -1.5|Walsall 52.6 -2.0|Warrington 53.4 -2.6|Watford 51.7 -0.4
Whitby 54.5 -0.6|Wick 58.4 -3.1|Wigan 53.5 -2.6|Winchester 51.1 -1.3|Wolverhampton 52.6 -2.1|Worcester 52.2 -2.2|Worthing 50.8 -0.4|Wrexham 53.0 -3.0|Yeovil 50.9 -2.6|York 54.0 -1.1
Athlone 53.4 -7.9|Cork 51.9 -8.5|Dublin 53.3 -6.3|Dundalk 54.0 -6.4|Galway 53.3 -9.1|Kilkenny 52.7 -7.3|Killarney 52.1 -9.5|Letterkenny 55.0 -7.7|Limerick 52.7 -8.6|Sligo 54.3 -8.5
Waterford 52.3 -7.1|Wexford 52.3 -6.5|Amsterdam 52.4 4.9|Athens 38.0 23.7|Auckland -36.8 174.8|Austin 30.3 -97.7|Barcelona 41.4 2.2|Berlin 52.5 13.4|Bengaluru 13.0 77.6|Boston 42.4 -71.1
Brisbane -27.5 153.0|Brussels 50.8 4.4|Budapest 47.5 19.0|Buenos Aires -34.6 -58.4|Cairo 30.0 31.2|Calgary 51.0 -114.1|Cape Town -33.9 18.4|Chicago 41.9 -87.6|Christchurch -43.5 172.6|Copenhagen 55.7 12.6
Delhi 28.6 77.2|Denver 39.7 -105.0|Dubai 25.2 55.3|Dunedin -45.9 170.5|Geneva 46.2 6.1|Halifax NS 44.6 -63.6|Hamburg 53.6 10.0|Helsinki 60.2 24.9|Hobart -42.9 147.3|Hong Kong 22.3 114.2
Istanbul 41.0 29.0|Johannesburg -26.2 28.0|Karachi 24.9 67.0|Krakow 50.1 19.9|Lagos 6.5 3.4|Lisbon 38.7 -9.1|Los Angeles 34.1 -118.2|Lyon 45.8 4.8|Madrid 40.4 -3.7|Malaga 36.7 -4.4
Melbourne -37.8 145.0|Mexico City 19.4 -99.1|Milan 45.5 9.2|Montreal 45.5 -73.6|Mumbai 19.1 72.9|Munich 48.1 11.6|Nairobi -1.3 36.8|New York 40.7 -74.0|Oslo 59.9 10.8|Paris 48.9 2.4
Perth WA -32.0 115.9|Philadelphia 40.0 -75.2|Portland 45.5 -122.7|Porto 41.2 -8.6|Prague 50.1 14.4|Reykjavik 64.1 -21.9|Rio de Janeiro -22.9 -43.2|Rome 41.9 12.5|San Francisco 37.8 -122.4|Sao Paulo -23.6 -46.6
Seattle 47.6 -122.3|Seoul 37.6 127.0|Singapore 1.4 103.8|Stockholm 59.3 18.1|Sydney -33.9 151.2|Tokyo 35.7 139.7|Toronto 43.7 -79.4|Vancouver 49.3 -123.1|Vienna 48.2 16.4|Warsaw 52.2 21.0
Washington 38.9 -77.0|Wellington -41.3 174.8|Zurich 47.4 8.5`
