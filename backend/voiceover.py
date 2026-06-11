"""
voiceover.py - Text-to-speech generation using Edge-TTS and Piper TTS.
Supports both cloud (Edge) and local (Piper) engines.
"""

import os
import uuid
import asyncio
import edge_tts
from database import get_db
from piper_tts import is_piper_voice, generate_piper_audio, get_piper_voice_list

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPLOADS_DIR = os.path.join(BASE_DIR, "data", "uploads")
os.makedirs(UPLOADS_DIR, exist_ok=True)

# Shared progress tracker — imported by main.py and piper_tts.py
VOICEOVER_PROGRESS = {}

# Available voices (Edge-TTS)
EDGE_VOICES = [
    {'id': 'af-ZA-AdriNeural', 'name': 'Adri (Female, ZA)', 'lang': 'af-ZA', 'engine': 'edge'},
    {'id': 'af-ZA-WillemNeural', 'name': 'Willem (Male, ZA)', 'lang': 'af-ZA', 'engine': 'edge'},
    {'id': 'am-ET-AmehaNeural', 'name': 'Ameha (Male, ET)', 'lang': 'am-ET', 'engine': 'edge'},
    {'id': 'am-ET-MekdesNeural', 'name': 'Mekdes (Female, ET)', 'lang': 'am-ET', 'engine': 'edge'},
    {'id': 'ar-AE-FatimaNeural', 'name': 'Fatima (Female, AE)', 'lang': 'ar-AE', 'engine': 'edge'},
    {'id': 'ar-AE-HamdanNeural', 'name': 'Hamdan (Male, AE)', 'lang': 'ar-AE', 'engine': 'edge'},
    {'id': 'ar-BH-AliNeural', 'name': 'Ali (Male, BH)', 'lang': 'ar-BH', 'engine': 'edge'},
    {'id': 'ar-BH-LailaNeural', 'name': 'Laila (Female, BH)', 'lang': 'ar-BH', 'engine': 'edge'},
    {'id': 'ar-DZ-AminaNeural', 'name': 'Amina (Female, DZ)', 'lang': 'ar-DZ', 'engine': 'edge'},
    {'id': 'ar-DZ-IsmaelNeural', 'name': 'Ismael (Male, DZ)', 'lang': 'ar-DZ', 'engine': 'edge'},
    {'id': 'ar-EG-SalmaNeural', 'name': 'Salma (Female, EG)', 'lang': 'ar-EG', 'engine': 'edge'},
    {'id': 'ar-EG-ShakirNeural', 'name': 'Shakir (Male, EG)', 'lang': 'ar-EG', 'engine': 'edge'},
    {'id': 'ar-IQ-BasselNeural', 'name': 'Bassel (Male, IQ)', 'lang': 'ar-IQ', 'engine': 'edge'},
    {'id': 'ar-IQ-RanaNeural', 'name': 'Rana (Female, IQ)', 'lang': 'ar-IQ', 'engine': 'edge'},
    {'id': 'ar-JO-SanaNeural', 'name': 'Sana (Female, JO)', 'lang': 'ar-JO', 'engine': 'edge'},
    {'id': 'ar-JO-TaimNeural', 'name': 'Taim (Male, JO)', 'lang': 'ar-JO', 'engine': 'edge'},
    {'id': 'ar-KW-FahedNeural', 'name': 'Fahed (Male, KW)', 'lang': 'ar-KW', 'engine': 'edge'},
    {'id': 'ar-KW-NouraNeural', 'name': 'Noura (Female, KW)', 'lang': 'ar-KW', 'engine': 'edge'},
    {'id': 'ar-LB-LaylaNeural', 'name': 'Layla (Female, LB)', 'lang': 'ar-LB', 'engine': 'edge'},
    {'id': 'ar-LB-RamiNeural', 'name': 'Rami (Male, LB)', 'lang': 'ar-LB', 'engine': 'edge'},
    {'id': 'ar-LY-ImanNeural', 'name': 'Iman (Female, LY)', 'lang': 'ar-LY', 'engine': 'edge'},
    {'id': 'ar-LY-OmarNeural', 'name': 'Omar (Male, LY)', 'lang': 'ar-LY', 'engine': 'edge'},
    {'id': 'ar-MA-JamalNeural', 'name': 'Jamal (Male, MA)', 'lang': 'ar-MA', 'engine': 'edge'},
    {'id': 'ar-MA-MounaNeural', 'name': 'Mouna (Female, MA)', 'lang': 'ar-MA', 'engine': 'edge'},
    {'id': 'ar-OM-AbdullahNeural', 'name': 'Abdullah (Male, OM)', 'lang': 'ar-OM', 'engine': 'edge'},
    {'id': 'ar-OM-AyshaNeural', 'name': 'Aysha (Female, OM)', 'lang': 'ar-OM', 'engine': 'edge'},
    {'id': 'ar-QA-AmalNeural', 'name': 'Amal (Female, QA)', 'lang': 'ar-QA', 'engine': 'edge'},
    {'id': 'ar-QA-MoazNeural', 'name': 'Moaz (Male, QA)', 'lang': 'ar-QA', 'engine': 'edge'},
    {'id': 'ar-SA-HamedNeural', 'name': 'Hamed (Male, SA)', 'lang': 'ar-SA', 'engine': 'edge'},
    {'id': 'ar-SA-ZariyahNeural', 'name': 'Zariyah (Female, SA)', 'lang': 'ar-SA', 'engine': 'edge'},
    {'id': 'ar-SY-AmanyNeural', 'name': 'Amany (Female, SY)', 'lang': 'ar-SY', 'engine': 'edge'},
    {'id': 'ar-SY-LaithNeural', 'name': 'Laith (Male, SY)', 'lang': 'ar-SY', 'engine': 'edge'},
    {'id': 'ar-TN-HediNeural', 'name': 'Hedi (Male, TN)', 'lang': 'ar-TN', 'engine': 'edge'},
    {'id': 'ar-TN-ReemNeural', 'name': 'Reem (Female, TN)', 'lang': 'ar-TN', 'engine': 'edge'},
    {'id': 'ar-YE-MaryamNeural', 'name': 'Maryam (Female, YE)', 'lang': 'ar-YE', 'engine': 'edge'},
    {'id': 'ar-YE-SalehNeural', 'name': 'Saleh (Male, YE)', 'lang': 'ar-YE', 'engine': 'edge'},
    {'id': 'az-AZ-BabekNeural', 'name': 'Babek (Male, AZ)', 'lang': 'az-AZ', 'engine': 'edge'},
    {'id': 'az-AZ-BanuNeural', 'name': 'Banu (Female, AZ)', 'lang': 'az-AZ', 'engine': 'edge'},
    {'id': 'bg-BG-BorislavNeural', 'name': 'Borislav (Male, BG)', 'lang': 'bg-BG', 'engine': 'edge'},
    {'id': 'bg-BG-KalinaNeural', 'name': 'Kalina (Female, BG)', 'lang': 'bg-BG', 'engine': 'edge'},
    {'id': 'bn-BD-NabanitaNeural', 'name': 'Nabanita (Female, BD)', 'lang': 'bn-BD', 'engine': 'edge'},
    {'id': 'bn-BD-PradeepNeural', 'name': 'Pradeep (Male, BD)', 'lang': 'bn-BD', 'engine': 'edge'},
    {'id': 'bn-IN-BashkarNeural', 'name': 'Bashkar (Male, IN)', 'lang': 'bn-IN', 'engine': 'edge'},
    {'id': 'bn-IN-TanishaaNeural', 'name': 'Tanishaa (Female, IN)', 'lang': 'bn-IN', 'engine': 'edge'},
    {'id': 'bs-BA-GoranNeural', 'name': 'Goran (Male, BA)', 'lang': 'bs-BA', 'engine': 'edge'},
    {'id': 'bs-BA-VesnaNeural', 'name': 'Vesna (Female, BA)', 'lang': 'bs-BA', 'engine': 'edge'},
    {'id': 'ca-ES-EnricNeural', 'name': 'Enric (Male, ES)', 'lang': 'ca-ES', 'engine': 'edge'},
    {'id': 'ca-ES-JoanaNeural', 'name': 'Joana (Female, ES)', 'lang': 'ca-ES', 'engine': 'edge'},
    {'id': 'cs-CZ-AntoninNeural', 'name': 'Antonin (Male, CZ)', 'lang': 'cs-CZ', 'engine': 'edge'},
    {'id': 'cs-CZ-VlastaNeural', 'name': 'Vlasta (Female, CZ)', 'lang': 'cs-CZ', 'engine': 'edge'},
    {'id': 'cy-GB-AledNeural', 'name': 'Aled (Male, GB)', 'lang': 'cy-GB', 'engine': 'edge'},
    {'id': 'cy-GB-NiaNeural', 'name': 'Nia (Female, GB)', 'lang': 'cy-GB', 'engine': 'edge'},
    {'id': 'da-DK-ChristelNeural', 'name': 'Christel (Female, DK)', 'lang': 'da-DK', 'engine': 'edge'},
    {'id': 'da-DK-JeppeNeural', 'name': 'Jeppe (Male, DK)', 'lang': 'da-DK', 'engine': 'edge'},
    {'id': 'de-AT-IngridNeural', 'name': 'Ingrid (Female, AT)', 'lang': 'de-AT', 'engine': 'edge'},
    {'id': 'de-AT-JonasNeural', 'name': 'Jonas (Male, AT)', 'lang': 'de-AT', 'engine': 'edge'},
    {'id': 'de-CH-JanNeural', 'name': 'Jan (Male, CH)', 'lang': 'de-CH', 'engine': 'edge'},
    {'id': 'de-CH-LeniNeural', 'name': 'Leni (Female, CH)', 'lang': 'de-CH', 'engine': 'edge'},
    {'id': 'de-DE-AmalaNeural', 'name': 'Amala (Female, DE)', 'lang': 'de-DE', 'engine': 'edge'},
    {'id': 'de-DE-ConradNeural', 'name': 'Conrad (Male, DE)', 'lang': 'de-DE', 'engine': 'edge'},
    {'id': 'de-DE-FlorianMultilingualNeural', 'name': 'Florian (Male, DE)', 'lang': 'de-DE', 'engine': 'edge'},
    {'id': 'de-DE-KatjaNeural', 'name': 'Katja (Female, DE)', 'lang': 'de-DE', 'engine': 'edge'},
    {'id': 'de-DE-KillianNeural', 'name': 'Killian (Male, DE)', 'lang': 'de-DE', 'engine': 'edge'},
    {'id': 'de-DE-SeraphinaMultilingualNeural', 'name': 'Seraphina (Female, DE)', 'lang': 'de-DE', 'engine': 'edge'},
    {'id': 'el-GR-AthinaNeural', 'name': 'Athina (Female, GR)', 'lang': 'el-GR', 'engine': 'edge'},
    {'id': 'el-GR-NestorasNeural', 'name': 'Nestoras (Male, GR)', 'lang': 'el-GR', 'engine': 'edge'},
    {'id': 'en-AU-NatashaNeural', 'name': 'Natasha (Female, AU)', 'lang': 'en-AU', 'engine': 'edge'},
    {'id': 'en-AU-WilliamMultilingualNeural', 'name': 'William (Male, AU)', 'lang': 'en-AU', 'engine': 'edge'},
    {'id': 'en-CA-ClaraNeural', 'name': 'Clara (Female, CA)', 'lang': 'en-CA', 'engine': 'edge'},
    {'id': 'en-CA-LiamNeural', 'name': 'Liam (Male, CA)', 'lang': 'en-CA', 'engine': 'edge'},
    {'id': 'en-GB-LibbyNeural', 'name': 'Libby (Female, GB)', 'lang': 'en-GB', 'engine': 'edge'},
    {'id': 'en-GB-MaisieNeural', 'name': 'Maisie (Female, GB)', 'lang': 'en-GB', 'engine': 'edge'},
    {'id': 'en-GB-RyanNeural', 'name': 'Ryan (Male, GB)', 'lang': 'en-GB', 'engine': 'edge'},
    {'id': 'en-GB-SoniaNeural', 'name': 'Sonia (Female, GB)', 'lang': 'en-GB', 'engine': 'edge'},
    {'id': 'en-GB-ThomasNeural', 'name': 'Thomas (Male, GB)', 'lang': 'en-GB', 'engine': 'edge'},
    {'id': 'en-HK-SamNeural', 'name': 'Sam (Male, HK)', 'lang': 'en-HK', 'engine': 'edge'},
    {'id': 'en-HK-YanNeural', 'name': 'Yan (Female, HK)', 'lang': 'en-HK', 'engine': 'edge'},
    {'id': 'en-IE-ConnorNeural', 'name': 'Connor (Male, IE)', 'lang': 'en-IE', 'engine': 'edge'},
    {'id': 'en-IE-EmilyNeural', 'name': 'Emily (Female, IE)', 'lang': 'en-IE', 'engine': 'edge'},
    {'id': 'en-IN-NeerjaExpressiveNeural', 'name': 'NeerjaExpressive (Female, IN)', 'lang': 'en-IN', 'engine': 'edge'},
    {'id': 'en-IN-NeerjaNeural', 'name': 'Neerja (Female, IN)', 'lang': 'en-IN', 'engine': 'edge'},
    {'id': 'en-IN-PrabhatNeural', 'name': 'Prabhat (Male, IN)', 'lang': 'en-IN', 'engine': 'edge'},
    {'id': 'en-KE-AsiliaNeural', 'name': 'Asilia (Female, KE)', 'lang': 'en-KE', 'engine': 'edge'},
    {'id': 'en-KE-ChilembaNeural', 'name': 'Chilemba (Male, KE)', 'lang': 'en-KE', 'engine': 'edge'},
    {'id': 'en-NG-AbeoNeural', 'name': 'Abeo (Male, NG)', 'lang': 'en-NG', 'engine': 'edge'},
    {'id': 'en-NG-EzinneNeural', 'name': 'Ezinne (Female, NG)', 'lang': 'en-NG', 'engine': 'edge'},
    {'id': 'en-NZ-MitchellNeural', 'name': 'Mitchell (Male, NZ)', 'lang': 'en-NZ', 'engine': 'edge'},
    {'id': 'en-NZ-MollyNeural', 'name': 'Molly (Female, NZ)', 'lang': 'en-NZ', 'engine': 'edge'},
    {'id': 'en-PH-JamesNeural', 'name': 'James (Male, PH)', 'lang': 'en-PH', 'engine': 'edge'},
    {'id': 'en-PH-RosaNeural', 'name': 'Rosa (Female, PH)', 'lang': 'en-PH', 'engine': 'edge'},
    {'id': 'en-SG-LunaNeural', 'name': 'Luna (Female, SG)', 'lang': 'en-SG', 'engine': 'edge'},
    {'id': 'en-SG-WayneNeural', 'name': 'Wayne (Male, SG)', 'lang': 'en-SG', 'engine': 'edge'},
    {'id': 'en-TZ-ElimuNeural', 'name': 'Elimu (Male, TZ)', 'lang': 'en-TZ', 'engine': 'edge'},
    {'id': 'en-TZ-ImaniNeural', 'name': 'Imani (Female, TZ)', 'lang': 'en-TZ', 'engine': 'edge'},
    {'id': 'en-US-AnaNeural', 'name': 'Ana (Female, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-AndrewMultilingualNeural', 'name': 'Andrew (Male, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-AndrewNeural', 'name': 'Andrew (Male, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-AriaNeural', 'name': 'Aria (Female, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-AvaMultilingualNeural', 'name': 'Ava (Female, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-AvaNeural', 'name': 'Ava (Female, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-BrianMultilingualNeural', 'name': 'Brian (Male, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-BrianNeural', 'name': 'Brian (Male, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-ChristopherNeural', 'name': 'Christopher (Male, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-EmmaMultilingualNeural', 'name': 'Emma (Female, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-EmmaNeural', 'name': 'Emma (Female, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-EricNeural', 'name': 'Eric (Male, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-GuyNeural', 'name': 'Guy (Male, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-JennyNeural', 'name': 'Jenny (Female, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-MichelleNeural', 'name': 'Michelle (Female, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-RogerNeural', 'name': 'Roger (Male, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-US-SteffanNeural', 'name': 'Steffan (Male, US)', 'lang': 'en-US', 'engine': 'edge'},
    {'id': 'en-ZA-LeahNeural', 'name': 'Leah (Female, ZA)', 'lang': 'en-ZA', 'engine': 'edge'},
    {'id': 'en-ZA-LukeNeural', 'name': 'Luke (Male, ZA)', 'lang': 'en-ZA', 'engine': 'edge'},
    {'id': 'es-AR-ElenaNeural', 'name': 'Elena (Female, AR)', 'lang': 'es-AR', 'engine': 'edge'},
    {'id': 'es-AR-TomasNeural', 'name': 'Tomas (Male, AR)', 'lang': 'es-AR', 'engine': 'edge'},
    {'id': 'es-BO-MarceloNeural', 'name': 'Marcelo (Male, BO)', 'lang': 'es-BO', 'engine': 'edge'},
    {'id': 'es-BO-SofiaNeural', 'name': 'Sofia (Female, BO)', 'lang': 'es-BO', 'engine': 'edge'},
    {'id': 'es-CL-CatalinaNeural', 'name': 'Catalina (Female, CL)', 'lang': 'es-CL', 'engine': 'edge'},
    {'id': 'es-CL-LorenzoNeural', 'name': 'Lorenzo (Male, CL)', 'lang': 'es-CL', 'engine': 'edge'},
    {'id': 'es-CO-GonzaloNeural', 'name': 'Gonzalo (Male, CO)', 'lang': 'es-CO', 'engine': 'edge'},
    {'id': 'es-CO-SalomeNeural', 'name': 'Salome (Female, CO)', 'lang': 'es-CO', 'engine': 'edge'},
    {'id': 'es-CR-JuanNeural', 'name': 'Juan (Male, CR)', 'lang': 'es-CR', 'engine': 'edge'},
    {'id': 'es-CR-MariaNeural', 'name': 'Maria (Female, CR)', 'lang': 'es-CR', 'engine': 'edge'},
    {'id': 'es-CU-BelkysNeural', 'name': 'Belkys (Female, CU)', 'lang': 'es-CU', 'engine': 'edge'},
    {'id': 'es-CU-ManuelNeural', 'name': 'Manuel (Male, CU)', 'lang': 'es-CU', 'engine': 'edge'},
    {'id': 'es-DO-EmilioNeural', 'name': 'Emilio (Male, DO)', 'lang': 'es-DO', 'engine': 'edge'},
    {'id': 'es-DO-RamonaNeural', 'name': 'Ramona (Female, DO)', 'lang': 'es-DO', 'engine': 'edge'},
    {'id': 'es-EC-AndreaNeural', 'name': 'Andrea (Female, EC)', 'lang': 'es-EC', 'engine': 'edge'},
    {'id': 'es-EC-LuisNeural', 'name': 'Luis (Male, EC)', 'lang': 'es-EC', 'engine': 'edge'},
    {'id': 'es-ES-AlvaroNeural', 'name': 'Alvaro (Male, ES)', 'lang': 'es-ES', 'engine': 'edge'},
    {'id': 'es-ES-ElviraNeural', 'name': 'Elvira (Female, ES)', 'lang': 'es-ES', 'engine': 'edge'},
    {'id': 'es-ES-XimenaNeural', 'name': 'Ximena (Female, ES)', 'lang': 'es-ES', 'engine': 'edge'},
    {'id': 'es-GQ-JavierNeural', 'name': 'Javier (Male, GQ)', 'lang': 'es-GQ', 'engine': 'edge'},
    {'id': 'es-GQ-TeresaNeural', 'name': 'Teresa (Female, GQ)', 'lang': 'es-GQ', 'engine': 'edge'},
    {'id': 'es-GT-AndresNeural', 'name': 'Andres (Male, GT)', 'lang': 'es-GT', 'engine': 'edge'},
    {'id': 'es-GT-MartaNeural', 'name': 'Marta (Female, GT)', 'lang': 'es-GT', 'engine': 'edge'},
    {'id': 'es-HN-CarlosNeural', 'name': 'Carlos (Male, HN)', 'lang': 'es-HN', 'engine': 'edge'},
    {'id': 'es-HN-KarlaNeural', 'name': 'Karla (Female, HN)', 'lang': 'es-HN', 'engine': 'edge'},
    {'id': 'es-MX-DaliaNeural', 'name': 'Dalia (Female, MX)', 'lang': 'es-MX', 'engine': 'edge'},
    {'id': 'es-MX-JorgeNeural', 'name': 'Jorge (Male, MX)', 'lang': 'es-MX', 'engine': 'edge'},
    {'id': 'es-NI-FedericoNeural', 'name': 'Federico (Male, NI)', 'lang': 'es-NI', 'engine': 'edge'},
    {'id': 'es-NI-YolandaNeural', 'name': 'Yolanda (Female, NI)', 'lang': 'es-NI', 'engine': 'edge'},
    {'id': 'es-PA-MargaritaNeural', 'name': 'Margarita (Female, PA)', 'lang': 'es-PA', 'engine': 'edge'},
    {'id': 'es-PA-RobertoNeural', 'name': 'Roberto (Male, PA)', 'lang': 'es-PA', 'engine': 'edge'},
    {'id': 'es-PE-AlexNeural', 'name': 'Alex (Male, PE)', 'lang': 'es-PE', 'engine': 'edge'},
    {'id': 'es-PE-CamilaNeural', 'name': 'Camila (Female, PE)', 'lang': 'es-PE', 'engine': 'edge'},
    {'id': 'es-PR-KarinaNeural', 'name': 'Karina (Female, PR)', 'lang': 'es-PR', 'engine': 'edge'},
    {'id': 'es-PR-VictorNeural', 'name': 'Victor (Male, PR)', 'lang': 'es-PR', 'engine': 'edge'},
    {'id': 'es-PY-MarioNeural', 'name': 'Mario (Male, PY)', 'lang': 'es-PY', 'engine': 'edge'},
    {'id': 'es-PY-TaniaNeural', 'name': 'Tania (Female, PY)', 'lang': 'es-PY', 'engine': 'edge'},
    {'id': 'es-SV-LorenaNeural', 'name': 'Lorena (Female, SV)', 'lang': 'es-SV', 'engine': 'edge'},
    {'id': 'es-SV-RodrigoNeural', 'name': 'Rodrigo (Male, SV)', 'lang': 'es-SV', 'engine': 'edge'},
    {'id': 'es-US-AlonsoNeural', 'name': 'Alonso (Male, US)', 'lang': 'es-US', 'engine': 'edge'},
    {'id': 'es-US-PalomaNeural', 'name': 'Paloma (Female, US)', 'lang': 'es-US', 'engine': 'edge'},
    {'id': 'es-UY-MateoNeural', 'name': 'Mateo (Male, UY)', 'lang': 'es-UY', 'engine': 'edge'},
    {'id': 'es-UY-ValentinaNeural', 'name': 'Valentina (Female, UY)', 'lang': 'es-UY', 'engine': 'edge'},
    {'id': 'es-VE-PaolaNeural', 'name': 'Paola (Female, VE)', 'lang': 'es-VE', 'engine': 'edge'},
    {'id': 'es-VE-SebastianNeural', 'name': 'Sebastian (Male, VE)', 'lang': 'es-VE', 'engine': 'edge'},
    {'id': 'et-EE-AnuNeural', 'name': 'Anu (Female, EE)', 'lang': 'et-EE', 'engine': 'edge'},
    {'id': 'et-EE-KertNeural', 'name': 'Kert (Male, EE)', 'lang': 'et-EE', 'engine': 'edge'},
    {'id': 'fa-IR-DilaraNeural', 'name': 'Dilara (Female, IR)', 'lang': 'fa-IR', 'engine': 'edge'},
    {'id': 'fa-IR-FaridNeural', 'name': 'Farid (Male, IR)', 'lang': 'fa-IR', 'engine': 'edge'},
    {'id': 'fi-FI-HarriNeural', 'name': 'Harri (Male, FI)', 'lang': 'fi-FI', 'engine': 'edge'},
    {'id': 'fi-FI-NooraNeural', 'name': 'Noora (Female, FI)', 'lang': 'fi-FI', 'engine': 'edge'},
    {'id': 'fil-PH-AngeloNeural', 'name': 'Angelo (Male, PH)', 'lang': 'fil-PH', 'engine': 'edge'},
    {'id': 'fil-PH-BlessicaNeural', 'name': 'Blessica (Female, PH)', 'lang': 'fil-PH', 'engine': 'edge'},
    {'id': 'fr-BE-CharlineNeural', 'name': 'Charline (Female, BE)', 'lang': 'fr-BE', 'engine': 'edge'},
    {'id': 'fr-BE-GerardNeural', 'name': 'Gerard (Male, BE)', 'lang': 'fr-BE', 'engine': 'edge'},
    {'id': 'fr-CA-AntoineNeural', 'name': 'Antoine (Male, CA)', 'lang': 'fr-CA', 'engine': 'edge'},
    {'id': 'fr-CA-JeanNeural', 'name': 'Jean (Male, CA)', 'lang': 'fr-CA', 'engine': 'edge'},
    {'id': 'fr-CA-SylvieNeural', 'name': 'Sylvie (Female, CA)', 'lang': 'fr-CA', 'engine': 'edge'},
    {'id': 'fr-CA-ThierryNeural', 'name': 'Thierry (Male, CA)', 'lang': 'fr-CA', 'engine': 'edge'},
    {'id': 'fr-CH-ArianeNeural', 'name': 'Ariane (Female, CH)', 'lang': 'fr-CH', 'engine': 'edge'},
    {'id': 'fr-CH-FabriceNeural', 'name': 'Fabrice (Male, CH)', 'lang': 'fr-CH', 'engine': 'edge'},
    {'id': 'fr-FR-DeniseNeural', 'name': 'Denise (Female, FR)', 'lang': 'fr-FR', 'engine': 'edge'},
    {'id': 'fr-FR-EloiseNeural', 'name': 'Eloise (Female, FR)', 'lang': 'fr-FR', 'engine': 'edge'},
    {'id': 'fr-FR-HenriNeural', 'name': 'Henri (Male, FR)', 'lang': 'fr-FR', 'engine': 'edge'},
    {'id': 'fr-FR-RemyMultilingualNeural', 'name': 'Remy (Male, FR)', 'lang': 'fr-FR', 'engine': 'edge'},
    {'id': 'fr-FR-VivienneMultilingualNeural', 'name': 'Vivienne (Female, FR)', 'lang': 'fr-FR', 'engine': 'edge'},
    {'id': 'ga-IE-ColmNeural', 'name': 'Colm (Male, IE)', 'lang': 'ga-IE', 'engine': 'edge'},
    {'id': 'ga-IE-OrlaNeural', 'name': 'Orla (Female, IE)', 'lang': 'ga-IE', 'engine': 'edge'},
    {'id': 'gl-ES-RoiNeural', 'name': 'Roi (Male, ES)', 'lang': 'gl-ES', 'engine': 'edge'},
    {'id': 'gl-ES-SabelaNeural', 'name': 'Sabela (Female, ES)', 'lang': 'gl-ES', 'engine': 'edge'},
    {'id': 'gu-IN-DhwaniNeural', 'name': 'Dhwani (Female, IN)', 'lang': 'gu-IN', 'engine': 'edge'},
    {'id': 'gu-IN-NiranjanNeural', 'name': 'Niranjan (Male, IN)', 'lang': 'gu-IN', 'engine': 'edge'},
    {'id': 'he-IL-AvriNeural', 'name': 'Avri (Male, IL)', 'lang': 'he-IL', 'engine': 'edge'},
    {'id': 'he-IL-HilaNeural', 'name': 'Hila (Female, IL)', 'lang': 'he-IL', 'engine': 'edge'},
    {'id': 'hi-IN-MadhurNeural', 'name': 'Madhur (Male, IN)', 'lang': 'hi-IN', 'engine': 'edge'},
    {'id': 'hi-IN-SwaraNeural', 'name': 'Swara (Female, IN)', 'lang': 'hi-IN', 'engine': 'edge'},
    {'id': 'hr-HR-GabrijelaNeural', 'name': 'Gabrijela (Female, HR)', 'lang': 'hr-HR', 'engine': 'edge'},
    {'id': 'hr-HR-SreckoNeural', 'name': 'Srecko (Male, HR)', 'lang': 'hr-HR', 'engine': 'edge'},
    {'id': 'hu-HU-NoemiNeural', 'name': 'Noemi (Female, HU)', 'lang': 'hu-HU', 'engine': 'edge'},
    {'id': 'hu-HU-TamasNeural', 'name': 'Tamas (Male, HU)', 'lang': 'hu-HU', 'engine': 'edge'},
    {'id': 'id-ID-ArdiNeural', 'name': 'Ardi (Male, ID)', 'lang': 'id-ID', 'engine': 'edge'},
    {'id': 'id-ID-GadisNeural', 'name': 'Gadis (Female, ID)', 'lang': 'id-ID', 'engine': 'edge'},
    {'id': 'is-IS-GudrunNeural', 'name': 'Gudrun (Female, IS)', 'lang': 'is-IS', 'engine': 'edge'},
    {'id': 'is-IS-GunnarNeural', 'name': 'Gunnar (Male, IS)', 'lang': 'is-IS', 'engine': 'edge'},
    {'id': 'it-IT-DiegoNeural', 'name': 'Diego (Male, IT)', 'lang': 'it-IT', 'engine': 'edge'},
    {'id': 'it-IT-ElsaNeural', 'name': 'Elsa (Female, IT)', 'lang': 'it-IT', 'engine': 'edge'},
    {'id': 'it-IT-GiuseppeMultilingualNeural', 'name': 'Giuseppe (Male, IT)', 'lang': 'it-IT', 'engine': 'edge'},
    {'id': 'it-IT-IsabellaNeural', 'name': 'Isabella (Female, IT)', 'lang': 'it-IT', 'engine': 'edge'},
    {'id': 'iu-Cans-CA-SiqiniqNeural', 'name': 'CA (Female, Cans)', 'lang': 'iu-Cans', 'engine': 'edge'},
    {'id': 'iu-Cans-CA-TaqqiqNeural', 'name': 'CA (Male, Cans)', 'lang': 'iu-Cans', 'engine': 'edge'},
    {'id': 'iu-Latn-CA-SiqiniqNeural', 'name': 'CA (Female, Latn)', 'lang': 'iu-Latn', 'engine': 'edge'},
    {'id': 'iu-Latn-CA-TaqqiqNeural', 'name': 'CA (Male, Latn)', 'lang': 'iu-Latn', 'engine': 'edge'},
    {'id': 'ja-JP-KeitaNeural', 'name': 'Keita (Male, JP)', 'lang': 'ja-JP', 'engine': 'edge'},
    {'id': 'ja-JP-NanamiNeural', 'name': 'Nanami (Female, JP)', 'lang': 'ja-JP', 'engine': 'edge'},
    {'id': 'jv-ID-DimasNeural', 'name': 'Dimas (Male, ID)', 'lang': 'jv-ID', 'engine': 'edge'},
    {'id': 'jv-ID-SitiNeural', 'name': 'Siti (Female, ID)', 'lang': 'jv-ID', 'engine': 'edge'},
    {'id': 'ka-GE-EkaNeural', 'name': 'Eka (Female, GE)', 'lang': 'ka-GE', 'engine': 'edge'},
    {'id': 'ka-GE-GiorgiNeural', 'name': 'Giorgi (Male, GE)', 'lang': 'ka-GE', 'engine': 'edge'},
    {'id': 'kk-KZ-AigulNeural', 'name': 'Aigul (Female, KZ)', 'lang': 'kk-KZ', 'engine': 'edge'},
    {'id': 'kk-KZ-DauletNeural', 'name': 'Daulet (Male, KZ)', 'lang': 'kk-KZ', 'engine': 'edge'},
    {'id': 'km-KH-PisethNeural', 'name': 'Piseth (Male, KH)', 'lang': 'km-KH', 'engine': 'edge'},
    {'id': 'km-KH-SreymomNeural', 'name': 'Sreymom (Female, KH)', 'lang': 'km-KH', 'engine': 'edge'},
    {'id': 'kn-IN-GaganNeural', 'name': 'Gagan (Male, IN)', 'lang': 'kn-IN', 'engine': 'edge'},
    {'id': 'kn-IN-SapnaNeural', 'name': 'Sapna (Female, IN)', 'lang': 'kn-IN', 'engine': 'edge'},
    {'id': 'ko-KR-HyunsuMultilingualNeural', 'name': 'Hyunsu (Male, KR)', 'lang': 'ko-KR', 'engine': 'edge'},
    {'id': 'ko-KR-InJoonNeural', 'name': 'InJoon (Male, KR)', 'lang': 'ko-KR', 'engine': 'edge'},
    {'id': 'ko-KR-SunHiNeural', 'name': 'SunHi (Female, KR)', 'lang': 'ko-KR', 'engine': 'edge'},
    {'id': 'lo-LA-ChanthavongNeural', 'name': 'Chanthavong (Male, LA)', 'lang': 'lo-LA', 'engine': 'edge'},
    {'id': 'lo-LA-KeomanyNeural', 'name': 'Keomany (Female, LA)', 'lang': 'lo-LA', 'engine': 'edge'},
    {'id': 'lt-LT-LeonasNeural', 'name': 'Leonas (Male, LT)', 'lang': 'lt-LT', 'engine': 'edge'},
    {'id': 'lt-LT-OnaNeural', 'name': 'Ona (Female, LT)', 'lang': 'lt-LT', 'engine': 'edge'},
    {'id': 'lv-LV-EveritaNeural', 'name': 'Everita (Female, LV)', 'lang': 'lv-LV', 'engine': 'edge'},
    {'id': 'lv-LV-NilsNeural', 'name': 'Nils (Male, LV)', 'lang': 'lv-LV', 'engine': 'edge'},
    {'id': 'mk-MK-AleksandarNeural', 'name': 'Aleksandar (Male, MK)', 'lang': 'mk-MK', 'engine': 'edge'},
    {'id': 'mk-MK-MarijaNeural', 'name': 'Marija (Female, MK)', 'lang': 'mk-MK', 'engine': 'edge'},
    {'id': 'ml-IN-MidhunNeural', 'name': 'Midhun (Male, IN)', 'lang': 'ml-IN', 'engine': 'edge'},
    {'id': 'ml-IN-SobhanaNeural', 'name': 'Sobhana (Female, IN)', 'lang': 'ml-IN', 'engine': 'edge'},
    {'id': 'mn-MN-BataaNeural', 'name': 'Bataa (Male, MN)', 'lang': 'mn-MN', 'engine': 'edge'},
    {'id': 'mn-MN-YesuiNeural', 'name': 'Yesui (Female, MN)', 'lang': 'mn-MN', 'engine': 'edge'},
    {'id': 'mr-IN-AarohiNeural', 'name': 'Aarohi (Female, IN)', 'lang': 'mr-IN', 'engine': 'edge'},
    {'id': 'mr-IN-ManoharNeural', 'name': 'Manohar (Male, IN)', 'lang': 'mr-IN', 'engine': 'edge'},
    {'id': 'ms-MY-OsmanNeural', 'name': 'Osman (Male, MY)', 'lang': 'ms-MY', 'engine': 'edge'},
    {'id': 'ms-MY-YasminNeural', 'name': 'Yasmin (Female, MY)', 'lang': 'ms-MY', 'engine': 'edge'},
    {'id': 'mt-MT-GraceNeural', 'name': 'Grace (Female, MT)', 'lang': 'mt-MT', 'engine': 'edge'},
    {'id': 'mt-MT-JosephNeural', 'name': 'Joseph (Male, MT)', 'lang': 'mt-MT', 'engine': 'edge'},
    {'id': 'my-MM-NilarNeural', 'name': 'Nilar (Female, MM)', 'lang': 'my-MM', 'engine': 'edge'},
    {'id': 'my-MM-ThihaNeural', 'name': 'Thiha (Male, MM)', 'lang': 'my-MM', 'engine': 'edge'},
    {'id': 'nb-NO-FinnNeural', 'name': 'Finn (Male, NO)', 'lang': 'nb-NO', 'engine': 'edge'},
    {'id': 'nb-NO-PernilleNeural', 'name': 'Pernille (Female, NO)', 'lang': 'nb-NO', 'engine': 'edge'},
    {'id': 'ne-NP-HemkalaNeural', 'name': 'Hemkala (Female, NP)', 'lang': 'ne-NP', 'engine': 'edge'},
    {'id': 'ne-NP-SagarNeural', 'name': 'Sagar (Male, NP)', 'lang': 'ne-NP', 'engine': 'edge'},
    {'id': 'nl-BE-ArnaudNeural', 'name': 'Arnaud (Male, BE)', 'lang': 'nl-BE', 'engine': 'edge'},
    {'id': 'nl-BE-DenaNeural', 'name': 'Dena (Female, BE)', 'lang': 'nl-BE', 'engine': 'edge'},
    {'id': 'nl-NL-ColetteNeural', 'name': 'Colette (Female, NL)', 'lang': 'nl-NL', 'engine': 'edge'},
    {'id': 'nl-NL-FennaNeural', 'name': 'Fenna (Female, NL)', 'lang': 'nl-NL', 'engine': 'edge'},
    {'id': 'nl-NL-MaartenNeural', 'name': 'Maarten (Male, NL)', 'lang': 'nl-NL', 'engine': 'edge'},
    {'id': 'pl-PL-MarekNeural', 'name': 'Marek (Male, PL)', 'lang': 'pl-PL', 'engine': 'edge'},
    {'id': 'pl-PL-ZofiaNeural', 'name': 'Zofia (Female, PL)', 'lang': 'pl-PL', 'engine': 'edge'},
    {'id': 'ps-AF-GulNawazNeural', 'name': 'GulNawaz (Male, AF)', 'lang': 'ps-AF', 'engine': 'edge'},
    {'id': 'ps-AF-LatifaNeural', 'name': 'Latifa (Female, AF)', 'lang': 'ps-AF', 'engine': 'edge'},
    {'id': 'pt-BR-AntonioNeural', 'name': 'Antonio (Male, BR)', 'lang': 'pt-BR', 'engine': 'edge'},
    {'id': 'pt-BR-FranciscaNeural', 'name': 'Francisca (Female, BR)', 'lang': 'pt-BR', 'engine': 'edge'},
    {'id': 'pt-BR-ThalitaMultilingualNeural', 'name': 'Thalita (Female, BR)', 'lang': 'pt-BR', 'engine': 'edge'},
    {'id': 'pt-PT-DuarteNeural', 'name': 'Duarte (Male, PT)', 'lang': 'pt-PT', 'engine': 'edge'},
    {'id': 'pt-PT-RaquelNeural', 'name': 'Raquel (Female, PT)', 'lang': 'pt-PT', 'engine': 'edge'},
    {'id': 'ro-RO-AlinaNeural', 'name': 'Alina (Female, RO)', 'lang': 'ro-RO', 'engine': 'edge'},
    {'id': 'ro-RO-EmilNeural', 'name': 'Emil (Male, RO)', 'lang': 'ro-RO', 'engine': 'edge'},
    {'id': 'ru-RU-DmitryNeural', 'name': 'Dmitry (Male, RU)', 'lang': 'ru-RU', 'engine': 'edge'},
    {'id': 'ru-RU-SvetlanaNeural', 'name': 'Svetlana (Female, RU)', 'lang': 'ru-RU', 'engine': 'edge'},
    {'id': 'si-LK-SameeraNeural', 'name': 'Sameera (Male, LK)', 'lang': 'si-LK', 'engine': 'edge'},
    {'id': 'si-LK-ThiliniNeural', 'name': 'Thilini (Female, LK)', 'lang': 'si-LK', 'engine': 'edge'},
    {'id': 'sk-SK-LukasNeural', 'name': 'Lukas (Male, SK)', 'lang': 'sk-SK', 'engine': 'edge'},
    {'id': 'sk-SK-ViktoriaNeural', 'name': 'Viktoria (Female, SK)', 'lang': 'sk-SK', 'engine': 'edge'},
    {'id': 'sl-SI-PetraNeural', 'name': 'Petra (Female, SI)', 'lang': 'sl-SI', 'engine': 'edge'},
    {'id': 'sl-SI-RokNeural', 'name': 'Rok (Male, SI)', 'lang': 'sl-SI', 'engine': 'edge'},
    {'id': 'so-SO-MuuseNeural', 'name': 'Muuse (Male, SO)', 'lang': 'so-SO', 'engine': 'edge'},
    {'id': 'so-SO-UbaxNeural', 'name': 'Ubax (Female, SO)', 'lang': 'so-SO', 'engine': 'edge'},
    {'id': 'sq-AL-AnilaNeural', 'name': 'Anila (Female, AL)', 'lang': 'sq-AL', 'engine': 'edge'},
    {'id': 'sq-AL-IlirNeural', 'name': 'Ilir (Male, AL)', 'lang': 'sq-AL', 'engine': 'edge'},
    {'id': 'sr-RS-NicholasNeural', 'name': 'Nicholas (Male, RS)', 'lang': 'sr-RS', 'engine': 'edge'},
    {'id': 'sr-RS-SophieNeural', 'name': 'Sophie (Female, RS)', 'lang': 'sr-RS', 'engine': 'edge'},
    {'id': 'su-ID-JajangNeural', 'name': 'Jajang (Male, ID)', 'lang': 'su-ID', 'engine': 'edge'},
    {'id': 'su-ID-TutiNeural', 'name': 'Tuti (Female, ID)', 'lang': 'su-ID', 'engine': 'edge'},
    {'id': 'sv-SE-MattiasNeural', 'name': 'Mattias (Male, SE)', 'lang': 'sv-SE', 'engine': 'edge'},
    {'id': 'sv-SE-SofieNeural', 'name': 'Sofie (Female, SE)', 'lang': 'sv-SE', 'engine': 'edge'},
    {'id': 'sw-KE-RafikiNeural', 'name': 'Rafiki (Male, KE)', 'lang': 'sw-KE', 'engine': 'edge'},
    {'id': 'sw-KE-ZuriNeural', 'name': 'Zuri (Female, KE)', 'lang': 'sw-KE', 'engine': 'edge'},
    {'id': 'sw-TZ-DaudiNeural', 'name': 'Daudi (Male, TZ)', 'lang': 'sw-TZ', 'engine': 'edge'},
    {'id': 'sw-TZ-RehemaNeural', 'name': 'Rehema (Female, TZ)', 'lang': 'sw-TZ', 'engine': 'edge'},
    {'id': 'ta-IN-PallaviNeural', 'name': 'Pallavi (Female, IN)', 'lang': 'ta-IN', 'engine': 'edge'},
    {'id': 'ta-IN-ValluvarNeural', 'name': 'Valluvar (Male, IN)', 'lang': 'ta-IN', 'engine': 'edge'},
    {'id': 'ta-LK-KumarNeural', 'name': 'Kumar (Male, LK)', 'lang': 'ta-LK', 'engine': 'edge'},
    {'id': 'ta-LK-SaranyaNeural', 'name': 'Saranya (Female, LK)', 'lang': 'ta-LK', 'engine': 'edge'},
    {'id': 'ta-MY-KaniNeural', 'name': 'Kani (Female, MY)', 'lang': 'ta-MY', 'engine': 'edge'},
    {'id': 'ta-MY-SuryaNeural', 'name': 'Surya (Male, MY)', 'lang': 'ta-MY', 'engine': 'edge'},
    {'id': 'ta-SG-AnbuNeural', 'name': 'Anbu (Male, SG)', 'lang': 'ta-SG', 'engine': 'edge'},
    {'id': 'ta-SG-VenbaNeural', 'name': 'Venba (Female, SG)', 'lang': 'ta-SG', 'engine': 'edge'},
    {'id': 'te-IN-MohanNeural', 'name': 'Mohan (Male, IN)', 'lang': 'te-IN', 'engine': 'edge'},
    {'id': 'te-IN-ShrutiNeural', 'name': 'Shruti (Female, IN)', 'lang': 'te-IN', 'engine': 'edge'},
    {'id': 'th-TH-NiwatNeural', 'name': 'Niwat (Male, TH)', 'lang': 'th-TH', 'engine': 'edge'},
    {'id': 'th-TH-PremwadeeNeural', 'name': 'Premwadee (Female, TH)', 'lang': 'th-TH', 'engine': 'edge'},
    {'id': 'tr-TR-AhmetNeural', 'name': 'Ahmet (Male, TR)', 'lang': 'tr-TR', 'engine': 'edge'},
    {'id': 'tr-TR-EmelNeural', 'name': 'Emel (Female, TR)', 'lang': 'tr-TR', 'engine': 'edge'},
    {'id': 'uk-UA-OstapNeural', 'name': 'Ostap (Male, UA)', 'lang': 'uk-UA', 'engine': 'edge'},
    {'id': 'uk-UA-PolinaNeural', 'name': 'Polina (Female, UA)', 'lang': 'uk-UA', 'engine': 'edge'},
    {'id': 'ur-IN-GulNeural', 'name': 'Gul (Female, IN)', 'lang': 'ur-IN', 'engine': 'edge'},
    {'id': 'ur-IN-SalmanNeural', 'name': 'Salman (Male, IN)', 'lang': 'ur-IN', 'engine': 'edge'},
    {'id': 'ur-PK-AsadNeural', 'name': 'Asad (Male, PK)', 'lang': 'ur-PK', 'engine': 'edge'},
    {'id': 'ur-PK-UzmaNeural', 'name': 'Uzma (Female, PK)', 'lang': 'ur-PK', 'engine': 'edge'},
    {'id': 'uz-UZ-MadinaNeural', 'name': 'Madina (Female, UZ)', 'lang': 'uz-UZ', 'engine': 'edge'},
    {'id': 'uz-UZ-SardorNeural', 'name': 'Sardor (Male, UZ)', 'lang': 'uz-UZ', 'engine': 'edge'},
    {'id': 'vi-VN-HoaiMyNeural', 'name': 'HoaiMy (Female, VN)', 'lang': 'vi-VN', 'engine': 'edge'},
    {'id': 'vi-VN-NamMinhNeural', 'name': 'NamMinh (Male, VN)', 'lang': 'vi-VN', 'engine': 'edge'},
    {'id': 'zh-CN-XiaoxiaoNeural', 'name': 'Xiaoxiao (Female, CN)', 'lang': 'zh-CN', 'engine': 'edge'},
    {'id': 'zh-CN-XiaoyiNeural', 'name': 'Xiaoyi (Female, CN)', 'lang': 'zh-CN', 'engine': 'edge'},
    {'id': 'zh-CN-YunjianNeural', 'name': 'Yunjian (Male, CN)', 'lang': 'zh-CN', 'engine': 'edge'},
    {'id': 'zh-CN-YunxiNeural', 'name': 'Yunxi (Male, CN)', 'lang': 'zh-CN', 'engine': 'edge'},
    {'id': 'zh-CN-YunxiaNeural', 'name': 'Yunxia (Male, CN)', 'lang': 'zh-CN', 'engine': 'edge'},
    {'id': 'zh-CN-YunyangNeural', 'name': 'Yunyang (Male, CN)', 'lang': 'zh-CN', 'engine': 'edge'},
    {'id': 'zh-CN-liaoning-XiaobeiNeural', 'name': 'liaoning (Female, CN)', 'lang': 'zh-CN', 'engine': 'edge'},
    {'id': 'zh-CN-shaanxi-XiaoniNeural', 'name': 'shaanxi (Female, CN)', 'lang': 'zh-CN', 'engine': 'edge'},
    {'id': 'zh-HK-HiuGaaiNeural', 'name': 'HiuGaai (Female, HK)', 'lang': 'zh-HK', 'engine': 'edge'},
    {'id': 'zh-HK-HiuMaanNeural', 'name': 'HiuMaan (Female, HK)', 'lang': 'zh-HK', 'engine': 'edge'},
    {'id': 'zh-HK-WanLungNeural', 'name': 'WanLung (Male, HK)', 'lang': 'zh-HK', 'engine': 'edge'},
    {'id': 'zh-TW-HsiaoChenNeural', 'name': 'HsiaoChen (Female, TW)', 'lang': 'zh-TW', 'engine': 'edge'},
    {'id': 'zh-TW-HsiaoYuNeural', 'name': 'HsiaoYu (Female, TW)', 'lang': 'zh-TW', 'engine': 'edge'},
    {'id': 'zh-TW-YunJheNeural', 'name': 'YunJhe (Male, TW)', 'lang': 'zh-TW', 'engine': 'edge'},
    {'id': 'zu-ZA-ThandoNeural', 'name': 'Thando (Female, ZA)', 'lang': 'zu-ZA', 'engine': 'edge'},
    {'id': 'zu-ZA-ThembaNeural', 'name': 'Themba (Male, ZA)', 'lang': 'zu-ZA', 'engine': 'edge'},
]


def get_available_voices() -> list:
    """Return the combined list of Piper + Edge TTS voices."""
    piper_voices = get_piper_voice_list()
    return piper_voices + EDGE_VOICES


async def _generate_edge_tts(text: str, voice: str, output_path: str, speed: float = 1.0, vo_id: str = None):
    """Internal async function to generate audio with Edge-TTS."""
    rate_str = ""
    if speed != 1.0:
        pct = int((speed - 1.0) * 100)
        rate_str = f"+{pct}%" if pct >= 0 else f"{pct}%"

    communicate = edge_tts.Communicate(text, voice, rate=rate_str if rate_str else "+0%")
    
    import re
    total_chunks = len(re.split(r'[.!?\n]+', text.strip()))
    total_chunks = max(1, total_chunks)
    chunk_count = 0

    with open(output_path, "wb") as f:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "SentenceBoundary":
                chunk_count += 1
                if vo_id:
                    progress = min(95, int((chunk_count / total_chunks) * 95))
                    VOICEOVER_PROGRESS[vo_id] = progress

    if vo_id:
        VOICEOVER_PROGRESS[vo_id] = 100


async def generate_voiceover(
    script_text: str,
    voice_name: str = "en-US-ChristopherNeural",
    speed: float = 1.0,
    project_id: str = None,
    save_db: bool = True,
    vo_id: str = None,
) -> dict:
    """
    Generate a voiceover audio file from text.
    Routes to Piper TTS or Edge TTS based on the voice ID.
    Returns metadata about the generated audio.
    """
    if not vo_id:
        vo_id = str(uuid.uuid4())[:12]
    filename = f"voiceover_{vo_id}.mp3"
    output_path = os.path.join(UPLOADS_DIR, filename)

    try:
        if is_piper_voice(voice_name):
            # Run Piper TTS (synchronous, run in executor to avoid blocking)
            loop = asyncio.get_event_loop()
            success = await loop.run_in_executor(
                None, generate_piper_audio, script_text, voice_name, output_path, speed, vo_id
            )
            if not success:
                return {"error": "Piper TTS synthesis failed. Check server logs."}
        else:
            # Edge TTS (async)
            await _generate_edge_tts(script_text, voice_name, output_path, speed, vo_id)
    except Exception as e:
        return {"error": f"TTS generation failed: {e}"}

    if not os.path.exists(output_path):
        return {"error": "Audio file was not created"}

    # Get duration using a simple check
    duration = 0.0
    try:
        from media import get_media_info
        info = get_media_info(output_path)
        duration = info.get("duration", 0.0)
    except Exception:
        pass

    # Save to database
    audio_url = f"/data/uploads/{filename}"
    if save_db:
        with get_db() as conn:
            conn.execute(
                """INSERT INTO voiceovers (id, project_id, script_text, voice_name, audio_path, duration)
                VALUES (?, ?, ?, ?, ?, ?)""",
                (vo_id, project_id, script_text, voice_name, audio_url, duration),
            )

    return {
        "id": vo_id,
        "project_id": project_id,
        "script_text": script_text,
        "voice_name": voice_name,
        "audio_path": audio_url,
        "audio_url": audio_url,
        "duration": duration,
    }


def get_voiceover(voiceover_id: str) -> dict:
    """Get a voiceover record by ID."""
    with get_db() as conn:
        row = conn.execute("SELECT * FROM voiceovers WHERE id = ?", (voiceover_id,)).fetchone()
        return dict(row) if row else None


def get_recent_voiceovers(limit: int = 5) -> list[dict]:
    """Get the most recent voiceovers."""
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM voiceovers ORDER BY created_at DESC LIMIT ?", (limit,)
        ).fetchall()
        return [dict(row) for row in rows]
