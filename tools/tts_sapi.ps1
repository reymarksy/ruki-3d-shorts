# Scratch voice-over with Windows SAPI (placeholder until the real VO is recorded).
# powershell -File tts_sapi.ps1 -Text script.txt -Out audio/vo.wav [-Rate 2]
param([string]$Text, [string]$Out, [int]$Rate = 2)
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$v = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Gender -eq 'Male' -and $_.VoiceInfo.Culture.Name -like 'en*' } | Select-Object -First 1
if ($v) { $s.SelectVoice($v.VoiceInfo.Name) }
$s.Rate = $Rate
$s.SetOutputToWaveFile((Resolve-Path -LiteralPath (Split-Path $Out -Parent)).Path + '\' + (Split-Path $Out -Leaf))
$s.Speak((Get-Content -Raw $Text))
$s.Dispose()
