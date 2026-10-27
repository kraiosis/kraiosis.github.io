# ---------------------------------------------------------------------------
#  fedeguzman.com :: console portfolio
#
#  Run it:      irm https://fedeguzman.com/cli.ps1 | iex
#  Then reuse:  fede skills          (jump to a section)
#               fede projects -Raw   (get objects for the pipeline)
#               fede -List           (list sections)
#
#  Read-only. It downloads public JSON from https://fedeguzman.com/api/v1/
#  and prints it. Nothing is installed or written to disk.
#  Works on Windows PowerShell 5.1 and PowerShell 7+ (Windows, macOS, Linux).
#
#  Note: keep this file pure ASCII and never call `exit` - it runs inside the
#  caller's session through Invoke-Expression.
# ---------------------------------------------------------------------------

$global:FedeApiBase = 'https://fedeguzman.com/api/v1'

function Get-FedeData {
    [CmdletBinding()]
    param([switch]$Refresh)
    if ($global:FedeData -and -not $Refresh) { return $global:FedeData }
    try {
        # TLS 1.2 for Windows PowerShell 5.1 on older .NET defaults
        [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 3072
    } catch { }
    $url = "$global:FedeApiBase/portfolio.json"
    $ProgressPreference = 'SilentlyContinue'
    $resp = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 20 -ErrorAction Stop
    # Decode as UTF-8 ourselves; 5.1 may guess Latin-1 and break accents.
    $text = [Text.Encoding]::UTF8.GetString($resp.RawContentStream.ToArray())
    $global:FedeData = $text | ConvertFrom-Json
    return $global:FedeData
}

# ---- drawing helpers -------------------------------------------------------

function Get-FedeWidth {
    $w = 80
    try { $w = $Host.UI.RawUI.WindowSize.Width } catch { }
    if (-not $w -or $w -lt 40) { $w = 80 }
    if ($w -gt 100) { $w = 100 }
    return $w - 2
}

$global:FedeBox = @{
    H  = [string][char]0x2500; V  = [string][char]0x2502
    TL = [string][char]0x256D; TR = [string][char]0x256E
    BL = [string][char]0x2570; BR = [string][char]0x256F
    Dot = [string][char]0x2022; Arrow = [string][char]0x203A
}

function Split-FedeText {
    param([string]$Text, [int]$Width)
    $lines = New-Object System.Collections.Generic.List[string]
    $line = ''
    foreach ($word in ($Text -split '\s+')) {
        if ($word -eq '') { continue }
        if ($line.Length -eq 0) { $line = $word }
        elseif (($line.Length + 1 + $word.Length) -le $Width) { $line = "$line $word" }
        else { $lines.Add($line); $line = $word }
    }
    if ($line.Length -gt 0) { $lines.Add($line) }
    return $lines
}

function Write-FedeWrapped {
    param([string]$Text, [int]$Indent = 2, [string]$Color = 'Gray', [string]$First = '')
    $w = (Get-FedeWidth) - $Indent
    $pad = ' ' * $Indent
    $i = 0
    foreach ($l in (Split-FedeText -Text $Text -Width ($w - $First.Length))) {
        if ($i -eq 0 -and $First) {
            Write-Host ($pad.Substring(0, [Math]::Max(0, $Indent - $First.Length)) + $First) -NoNewline -ForegroundColor DarkYellow
            Write-Host $l -ForegroundColor $Color
        } else {
            Write-Host ($pad + $l) -ForegroundColor $Color
        }
        $i++
    }
}

function Write-FedeRule {
    param([string]$Title = '', [string]$Color = 'DarkCyan')
    $w = Get-FedeWidth
    $b = $global:FedeBox
    if ($Title) {
        $left = $b.H * 2 + ' '
        Write-Host ''
        Write-Host $left -NoNewline -ForegroundColor $Color
        Write-Host $Title -NoNewline -ForegroundColor White
        $rest = $w - $left.Length - $Title.Length - 1
        if ($rest -lt 0) { $rest = 0 }
        Write-Host (' ' + ($b.H * $rest)) -ForegroundColor $Color
    } else {
        Write-Host ($b.H * $w) -ForegroundColor $Color
    }
}

function Write-FedeKV {
    param([string]$Key, [string]$Value, [int]$KeyWidth = 11)
    Write-Host ('  ' + $Key.PadRight($KeyWidth)) -NoNewline -ForegroundColor DarkGray
    Write-Host $Value -ForegroundColor Cyan
}

function Write-FedeBanner {
    param($d)
    $b = $global:FedeBox
    $w = [Math]::Min((Get-FedeWidth), 76)
    $inner = $w - 2
    $rows = @(
        @{ t = ''; c = 'White' },
        @{ t = '  ' + $d.profile.shortName; c = 'White' },
        @{ t = '  ' + $d.profile.headline; c = 'Cyan' },
        @{ t = '  ' + $d.profile.location + '   ' + $d.profile.availability; c = 'DarkGray' },
        @{ t = ''; c = 'White' }
    )
    Write-Host ''
    Write-Host ($b.TL + ($b.H * $inner) + $b.TR) -ForegroundColor DarkCyan
    foreach ($r in $rows) {
        $t = $r.t
        if ($t.Length -gt $inner) { $t = $t.Substring(0, $inner - 1) + '.' }
        Write-Host $b.V -NoNewline -ForegroundColor DarkCyan
        Write-Host $t.PadRight($inner) -NoNewline -ForegroundColor $r.c
        Write-Host $b.V -ForegroundColor DarkCyan
    }
    Write-Host ($b.BL + ($b.H * $inner) + $b.BR) -ForegroundColor DarkCyan
}

# ---- sections --------------------------------------------------------------

$global:FedeSections = [ordered]@{
    '1' = @{ name = 'about';        title = 'About' }
    '2' = @{ name = 'experience';   title = 'Experience' }
    '3' = @{ name = 'skills';       title = 'Skills' }
    '4' = @{ name = 'capabilities'; title = 'What I can do for you' }
    '5' = @{ name = 'projects';     title = 'Projects & design work' }
    '6' = @{ name = 'education';    title = 'Education & certification' }
    '7' = @{ name = 'goals';        title = 'Goals' }
    '8' = @{ name = 'contact';      title = 'Contact' }
    '9' = @{ name = 'api';          title = 'Use the API' }
    'g' = @{ name = 'guide';        title = 'How to use this API' }
}

function Show-FedeSection {
    param([string]$Name, $d)
    $b = $global:FedeBox
    switch ($Name) {
        'about' {
            Write-FedeRule 'About'
            Write-Host ''
            Write-FedeWrapped $d.profile.summary -Color Gray
            Write-Host ''
            foreach ($h in $d.profile.highlights) {
                $first = $true
                foreach ($l in (Split-FedeText -Text $h.label -Width ((Get-FedeWidth) - 13))) {
                    if ($first) { Write-Host ('  ' + $h.value.PadLeft(7)) -NoNewline -ForegroundColor Yellow; $first = $false }
                    else { Write-Host (' ' * 9) -NoNewline }
                    Write-Host ('  ' + $l) -ForegroundColor Gray
                }
            }
            Write-Host ''
            Write-Host '  Ventures' -ForegroundColor White
            foreach ($v in $d.profile.ventures) {
                Write-Host ('    ' + $b.Dot + ' ') -NoNewline -ForegroundColor DarkYellow
                Write-Host $v.name -NoNewline -ForegroundColor Cyan
                Write-Host ('  ' + $v.note) -ForegroundColor DarkGray
            }
            Write-Host ''
            Write-Host '  Writing' -ForegroundColor White
            Write-Host ('    ' + $d.writing.name) -ForegroundColor Cyan
            Write-FedeWrapped $d.writing.description -Indent 4
        }
        'experience' {
            Write-FedeRule 'Experience'
            foreach ($job in $d.experience) {
                Write-Host ''
                Write-Host ('  ' + $job.role) -ForegroundColor White
                Write-Host ('  ' + $job.company) -NoNewline -ForegroundColor Cyan
                Write-Host ('  ' + $job.location + '  ') -NoNewline -ForegroundColor DarkGray
                Write-Host $job.period -ForegroundColor Yellow
                foreach ($p in $job.points) { Write-FedeWrapped $p -Indent 6 -First ($b.Arrow + ' ') }
                Write-Host ('      ' + ($job.tags -join '  ')) -ForegroundColor DarkCyan
            }
        }
        'skills' {
            Write-FedeRule 'Skills'
            Write-Host ''
            $kw = 26
            foreach ($g in $d.skills) {
                $items = $g.items -join ', '
                $lines = Split-FedeText -Text $items -Width ((Get-FedeWidth) - $kw - 2)
                $first = $true
                foreach ($l in $lines) {
                    if ($first) { Write-Host ('  ' + $g.group.PadRight($kw)) -NoNewline -ForegroundColor Yellow; $first = $false }
                    else { Write-Host ('  ' + (' ' * $kw)) -NoNewline }
                    Write-Host $l -ForegroundColor Gray
                }
            }
        }
        'capabilities' {
            Write-FedeRule 'What I can do for you'
            foreach ($c in $d.capabilities) {
                Write-Host ''
                Write-Host ('  ' + $c.title) -ForegroundColor Cyan
                Write-FedeWrapped $c.text -Indent 4
            }
        }
        'projects' {
            Write-FedeRule 'Open source on GitHub'
            foreach ($p in $d.projects) {
                Write-Host ''
                Write-Host ('  ' + $p.name) -NoNewline -ForegroundColor White
                Write-Host ('  ' + $p.kind + ', ' + $p.language) -ForegroundColor DarkGray
                Write-FedeWrapped $p.description -Indent 4
                Write-Host ('    ' + $p.url) -ForegroundColor DarkCyan
            }
            Write-FedeRule 'Sites & apps I built'
            foreach ($c in ($d.clientWork | Where-Object { $_.featured })) {
                Write-Host ''
                Write-Host ('  ' + $c.name) -NoNewline -ForegroundColor White
                Write-Host ('  ' + $c.kind) -ForegroundColor DarkGray
                Write-FedeWrapped $c.description -Indent 4
                if ($c.links) {
                    foreach ($l in $c.links) {
                        Write-Host ('    ' + $l.label.PadRight(12)) -NoNewline -ForegroundColor DarkGray
                        Write-Host $l.url -ForegroundColor DarkCyan
                    }
                } else { Write-Host ('    ' + $c.url) -ForegroundColor DarkCyan }
            }
            Write-Host ''
            Write-Host '  Also' -ForegroundColor White
            foreach ($c in ($d.clientWork | Where-Object { -not $_.featured })) {
                Write-Host ('    ' + $b.Dot + ' ') -NoNewline -ForegroundColor DarkYellow
                Write-Host $c.name -NoNewline -ForegroundColor Gray
                Write-Host ('  ' + $c.url) -ForegroundColor DarkCyan
            }
            Write-FedeRule 'Design on Behance'
            Write-Host ''
            foreach ($x in $d.design) {
                Write-Host ('  ' + $b.Dot + ' ') -NoNewline -ForegroundColor DarkYellow
                Write-Host $x.name -NoNewline -ForegroundColor White
                Write-Host ('  ' + $x.kind) -ForegroundColor DarkGray
            }
            Write-Host ''
            Write-Host ('  More: ' + $d.contact.behance) -ForegroundColor DarkCyan
        }
        'education' {
            Write-FedeRule 'Education & certification'
            foreach ($e in $d.education) {
                Write-Host ''
                Write-Host ('  ' + $e.degree) -ForegroundColor White
                Write-Host ('  ' + $e.school) -NoNewline -ForegroundColor Cyan
                Write-Host ('  ' + $e.period + '  ') -NoNewline -ForegroundColor Yellow
                Write-Host $e.detail -ForegroundColor Gray
            }
            foreach ($c in $d.certifications) {
                Write-Host ''
                Write-Host ('  ' + $c.name) -ForegroundColor White
                Write-Host ('  Credential ' + $c.id) -ForegroundColor DarkGray
            }
        }
        'goals' {
            Write-FedeRule 'Goals'
            Write-Host ''
            Write-Host '  Looking for' -ForegroundColor Yellow
            foreach ($g in $d.goals.lookingFor) { Write-FedeWrapped $g -Indent 6 -First ($b.Arrow + ' ') }
            Write-Host ''
            Write-Host '  Growing into' -ForegroundColor Yellow
            foreach ($g in $d.goals.growingInto) { Write-FedeWrapped $g -Indent 6 -First ($b.Arrow + ' ') }
            Write-Host ''
            Write-Host '  How I work' -ForegroundColor Yellow
            Write-FedeWrapped $d.goals.workStyle -Indent 6 -Color White
        }
        'contact' {
            Write-FedeRule 'Contact'
            Write-Host ''
            Write-FedeKV 'Email' $d.contact.email
            Write-FedeKV 'Website' $d.contact.website
            Write-FedeKV 'LinkedIn' $d.contact.linkedin
            Write-FedeKV 'GitHub' $d.contact.github
            Write-FedeKV 'Behance' $d.contact.behance
            Write-Host ''
            Write-Host ('  ' + $d.profile.availability + '.') -ForegroundColor White
        }
        'api' {
            Write-FedeRule 'Use the API'
            Write-Host ''
            Write-FedeWrapped 'Every section is a public JSON endpoint. Invoke-RestMethod turns it into PowerShell objects you can filter, sort and format.'
            Write-Host ''
            $ex = @(
                @('All endpoints',     "irm $global:FedeApiBase/index.json | % endpoints"),
                @('Experience table',  "irm $global:FedeApiBase/experience.json | ft role, company, period"),
                @('Python projects',   "irm $global:FedeApiBase/projects.json | ? language -eq Python"),
                @('From this session', "fede skills -Raw | % items"),
                @('Step-by-step guide', 'fede guide')
            )
            foreach ($e in $ex) {
                Write-Host ('  ' + $e[0]) -ForegroundColor DarkGray
                Write-Host ('  PS> ') -NoNewline -ForegroundColor Yellow
                Write-Host $e[1] -ForegroundColor Cyan
            }
            Write-Host ''
            Write-Host ('  Docs: ' + $d.meta.docs) -ForegroundColor DarkCyan
        }
        'guide' {
            $h = $d.help
            Write-FedeRule 'How to use this API'
            Write-Host ''
            Write-FedeWrapped $h.intro
            Write-Host ''
            Write-Host '  Getting started' -ForegroundColor Yellow
            $n = 1
            foreach ($st in $h.steps) {
                Write-Host ''
                Write-Host ('  ' + $n + '. ') -NoNewline -ForegroundColor Yellow
                Write-Host $st.title -ForegroundColor White
                Write-FedeWrapped $st.text -Indent 5
                if ($st.command) {
                    $pr = if ($st.prompt) { $st.prompt } else { 'PS>' }
                    Write-Host ('     ' + $pr + ' ') -NoNewline -ForegroundColor Yellow
                    Write-Host $st.command -ForegroundColor Cyan
                }
                $n++
            }
            Write-Host ''
            Write-Host '  Commands' -ForegroundColor Yellow
            foreach ($c in $h.commands) {
                Write-Host ('    ' + $c.command.PadRight(26)) -NoNewline -ForegroundColor Cyan
                $lines = Split-FedeText -Text $c.does -Width ((Get-FedeWidth) - 32)
                $first = $true
                foreach ($l in $lines) {
                    if (-not $first) { Write-Host (' ' * 30) -NoNewline }
                    Write-Host $l -ForegroundColor Gray
                    $first = $false
                }
            }
            Write-Host ''
            Write-Host '  Examples' -ForegroundColor Yellow
            foreach ($e in $h.examples) {
                Write-Host ''
                Write-Host ('    ' + $e.title) -ForegroundColor DarkGray
                $prompt = if ($e.shell -eq 'bash') { '    $ ' } else { '    PS> ' }
                Write-Host $prompt -NoNewline -ForegroundColor Yellow
                Write-Host $e.command -ForegroundColor Cyan
            }
            Write-Host ''
            Write-Host '  If something goes wrong' -ForegroundColor Yellow
            foreach ($t in $h.troubleshooting) {
                Write-Host ''
                Write-Host ('    ' + $t.problem) -ForegroundColor White
                Write-FedeWrapped $t.fix -Indent 4
            }
            Write-Host ''
            Write-FedeWrapped $h.browser -Color DarkGray
        }
        default { Write-Host "  Unknown section '$Name'. Try: fede -List" -ForegroundColor Red }
    }
    Write-Host ''
}

function Show-FedeMenu {
    $b = $global:FedeBox
    Write-Host ''
    $keys = @($global:FedeSections.Keys)
    $half = [Math]::Ceiling($keys.Count / 2)
    for ($i = 0; $i -lt $half; $i++) {
        $l = $keys[$i]; $r = if ($i + $half -lt $keys.Count) { $keys[$i + $half] } else { $null }
        Write-Host ('  [' + $l + '] ') -NoNewline -ForegroundColor Yellow
        $lt = $global:FedeSections[$l].title
        if ($r) {
            Write-Host $lt.PadRight(30) -NoNewline -ForegroundColor Gray
            Write-Host ('[' + $r + '] ') -NoNewline -ForegroundColor Yellow
            Write-Host $global:FedeSections[$r].title -ForegroundColor Gray
        } else { Write-Host $lt -ForegroundColor Gray }
    }
    Write-Host ''
    Write-Host '  [a] ' -NoNewline -ForegroundColor Yellow
    Write-Host 'Show everything'.PadRight(30) -NoNewline -ForegroundColor Gray
    Write-Host '[w] ' -NoNewline -ForegroundColor Yellow
    Write-Host 'Open the website' -ForegroundColor Gray
    Write-Host '  [m] ' -NoNewline -ForegroundColor Yellow
    Write-Host 'Menu'.PadRight(30) -NoNewline -ForegroundColor Gray
    Write-Host '[q] ' -NoNewline -ForegroundColor Yellow
    Write-Host 'Quit' -ForegroundColor Gray
}

function Resolve-FedeSection {
    param([string]$Key)
    $k = "$Key".Trim().ToLower()
    if ($k -in @('help', 'docs', 'h', '?')) { $k = 'guide' }
    if ($k -in @('sites', 'apps', 'clientwork', 'work')) { $k = 'projects' }
    if ($global:FedeSections.Contains($k)) { return $global:FedeSections[$k].name }
    foreach ($s in $global:FedeSections.Values) { if ($s.name -eq $k -or ($k.Length -ge 3 -and $s.name.StartsWith($k))) { return $s.name } }
    return $null
}

# ---- entry point -----------------------------------------------------------

function Get-FedeGuzman {
    <#
    .SYNOPSIS
    Federico Guzman's portfolio in your terminal.
    .EXAMPLE
    fede
    .EXAMPLE
    fede experience
    .EXAMPLE
    fede projects -Raw | Format-Table name, language
    .EXAMPLE
    fede guide
    .EXAMPLE
    irm https://fedeguzman.com/api/v1/experience.json | Format-Table role, company, period
    .LINK
    https://fedeguzman.com/api/
    #>
    [CmdletBinding()]
    param(
        [Parameter(Position = 0)] [string]$Section,
        [switch]$Raw,
        [switch]$List,
        [switch]$Refresh
    )

    try { $d = Get-FedeData -Refresh:$Refresh }
    catch {
        Write-Host ''
        Write-Host "  Couldn't reach $global:FedeApiBase ($($_.Exception.Message))." -ForegroundColor Red
        Write-Host '  Check your connection and run: fede -Refresh' -ForegroundColor Gray
        return
    }

    if ($List) {
        foreach ($k in $global:FedeSections.Keys) {
            [pscustomobject]@{ Key = $k; Section = $global:FedeSections[$k].name; Title = $global:FedeSections[$k].title }
        }
        return
    }

    if ($Section) {
        $name = Resolve-FedeSection $Section
        if ($Raw) {
            if (-not $Section -or $Section -eq 'all') { return $d }
            $prop = switch ($name) { 'about' { 'profile' } 'api' { 'meta' } 'guide' { 'help' } default { $name } }
            if ($prop -and $d.PSObject.Properties[$prop]) { return $d.$prop }
            Write-Host "  Unknown section '$Section'. Try: fede -List" -ForegroundColor Red
            return
        }
        if ($Section -eq 'all') { foreach ($s in $global:FedeSections.Values) { Show-FedeSection $s.name $d }; return }
        if (-not $name) { Write-Host "  Unknown section '$Section'. Try: fede -List" -ForegroundColor Red; return }
        Show-FedeSection $name $d
        return
    }

    if ($Raw) { return $d }

    Write-FedeBanner $d

    # No keyboard (piped or CI)? Print everything once instead of prompting.
    $interactive = $true
    try { if ([Console]::IsInputRedirected) { $interactive = $false } } catch { }
    if (-not $interactive) {
        foreach ($s in $global:FedeSections.Values) { Show-FedeSection $s.name $d }
        return
    }

    Show-FedeMenu
    while ($true) {
        Write-Host ''
        Write-Host '  fede' -NoNewline -ForegroundColor Cyan
        Write-Host ' > ' -NoNewline -ForegroundColor Yellow
        $choice = Read-Host
        if ($null -eq $choice) { break }
        $c = $choice.Trim().ToLower()
        if ($c -eq '') { continue }
        if ($c -in @('q', 'quit', 'exit')) { break }
        if ($c -in @('m', 'menu')) { Write-FedeBanner $d; Show-FedeMenu; continue }
        if ($c -in @('help', '?', 'h')) { Show-FedeSection 'guide' $d; continue }
        if ($c -in @('a', 'all')) { foreach ($s in $global:FedeSections.Values) { Show-FedeSection $s.name $d }; continue }
        if ($c -in @('w', 'web', 'site')) {
            try { Start-Process $d.contact.website; Write-Host '  Opening the website...' -ForegroundColor DarkGray }
            catch { Write-Host ('  Open ' + $d.contact.website + ' in your browser.') -ForegroundColor Gray }
            continue
        }
        $name = Resolve-FedeSection $c
        if ($name) { Show-FedeSection $name $d }
        else { Write-Host "  '$choice' isn't an option. Type a number, a section name, g for the guide, or m for the menu." -ForegroundColor DarkYellow }
    }

    Write-Host ''
    Write-Host '  Thanks for stopping by. The command stays loaded in this session:' -ForegroundColor Gray
    Write-Host '  PS> ' -NoNewline -ForegroundColor Yellow
    Write-Host 'fede skills' -NoNewline -ForegroundColor Cyan
    Write-Host '    PS> ' -NoNewline -ForegroundColor Yellow
    Write-Host 'fede projects -Raw | ft name, language' -ForegroundColor Cyan
    Write-Host ''
}

Set-Alias -Name fede -Value Get-FedeGuzman -Scope Global
Get-FedeGuzman
