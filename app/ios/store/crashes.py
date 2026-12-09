#!/usr/bin/env python3
"""Read-only: the crash, hang and disk-write signatures Apple has grouped for the app's recent builds, each with its
anonymized stack traces (App Store Connect API: /v1/builds/{id}/diagnosticSignatures, then .../logs). Changes nothing.

usage: python3 app/ios/store/crashes.py [builds]     (the App Store crashes workflow runs it; credentials as in asc.py)

Apple only groups a crash into a signature once enough devices report it, a few days after a release, so a single
crash may not be here: then Xcode's Organizer (Crashes) on a Mac signed in to the team is the place to look.
The repository is public, so its workflow logs are too: this prints stack frames, iOS versions and device models,
never anything else from the logs (no identifiers).
"""
import sys
from asc import ApiError, app as get_app, request


def get(path):
    try:
        return request('GET', path)
    except ApiError as e:
        print(f'  (not readable: {e.code})')
        return None


def frames(node, depth=0, out=None):
    """The stack frames of one call-stack tree, most recent first, as 'library  symbol' lines."""
    out = [] if out is None else out
    for f in node.get('callStackFrames') or node.get('subFrames') or []:
        lib = f.get('binaryName') or ''
        sym = f.get('rawFrame') or f.get('symbolName') or f.get('address') or ''
        out.append(f"{'  ' * min(depth, 6)}{lib:28} {sym}".rstrip())
        frames(f, depth + 1, out)
    return out


def main():
    count = int(sys.argv[1]) if len(sys.argv) > 1 else 3
    app_id = get_app()['id']
    builds = (get(f'/v1/builds?filter[app]={app_id}&sort=-uploadedDate&limit={count}&include=preReleaseVersion') or {})
    versions = {i['id']: i['attributes'].get('version') for i in builds.get('included', [])}
    for b in builds.get('data', []):
        version = versions.get((b['relationships'].get('preReleaseVersion', {}).get('data') or {}).get('id'), '?')
        print(f"\n## Build {b['attributes']['version']} (version {version})")
        sigs = (get(f"/v1/builds/{b['id']}/diagnosticSignatures?limit=50") or {}).get('data', [])
        if not sigs:
            print('- No signatures yet')
        for s in sigs:
            a = s['attributes']
            print(f"\n### {a.get('diagnosticType')}: {a.get('signature')} (weight {a.get('weight')})")
            logs = get(f"/v1/diagnosticSignatures/{s['id']}/logs?limit=3") or {}
            for product in logs.get('productData', []):
                for d in product.get('diagnosticLogs', [])[:3]:
                    meta = d.get('diagnosticMetaData') or {}
                    print(f"- iOS {meta.get('osVersion')}, {meta.get('deviceType')}, {meta.get('event') or ''}".rstrip(', '))
                    for tree in (d.get('callStackTree') or {}).get('callStacks', [])[:2]:
                        for line in frames(tree)[:40]:
                            print('    ' + line)


if __name__ == '__main__':
    main()
