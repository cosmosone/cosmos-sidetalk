#!/usr/bin/env python3
"""
Cosmos SideTalk - Development Cleanup Script

This script cleans up unnecessary documentation, temporary files, and development artifacts
from the cosmos-sidetalk project while preserving essential files.

Since cosmos-gateway handles all backend documentation, we can safely remove
redundant documentation from this frontend React Native project.

Protected files (never deleted):
- AGENTS.md, GEMINI.md, CLAUDE.md (AI assistant configurations)
- dev-cleanup.py (this script)
- README.md (essential project info)
- All active source code and configuration files

Usage:
    python dev-cleanup.py [--dry-run] [--verbose]
"""

import os
import shutil
import sys
import argparse
from pathlib import Path
from typing import List, Set

# Project root directory
PROJECT_ROOT = Path(__file__).parent.absolute()

# Files and directories that should NEVER be deleted
PROTECTED_FILES = {
    'AGENTS.md',
    'GEMINI.md',
    'CLAUDE.md',
    'dev-cleanup.py',
    'README.md',
    'package.json',
    'package-lock.json',
    'app.json',
    'eas.json',
    'tsconfig.json',
    'metro.config.js',
    'global.css',
    'global.d.ts',
    'expo-env.d.ts',
    'App.tsx',
    'index.tsx',
    'index.web.tsx',
    '.gitignore',
    '.easignore'
}

PROTECTED_DIRECTORIES = {
    'src',
    'assets/images',  # Keep actual app assets
    'polyfills',
    'patches',
    'public',
    'types',
    'node_modules',
    '.expo',
    '.vscode',
    '.git'
}

# Files/patterns to remove (documentation and temporary files)
CLEANUP_PATTERNS = {
    # Documentation files (cosmos-gateway handles backend docs)
    'API_REFERENCE.md',
    'ARCHITECTURE_DIAGRAMS.md',
    'COMPONENT_ARCHITECTURE.md',
    'MIGRATION_PLAN.md',
    'PROJECT_DOCUMENTATION.md',
    'SETUP_GUIDE.md',
    'INSTALLATION.md',
    'DEPLOYMENT.md',

    # Development tools and temporary files
    'dev-app.py',
    'generate_assets.html',
    'fontawesome.css',
    '.env.raw',
    '.env.backup',
    '.env.old',

    # Log and cache files
    '*.log',
    '*.tmp',
    '*.temp',
    '*.cache',
    '*.old',
    '*.backup',
    '*.bak'
}

# Directories to remove completely
CLEANUP_DIRECTORIES = {
    'docs',
    '__create',
    'caches',
    '.metro-virtual',
    'temp',
    'tmp'
}

def is_protected_file(file_path: Path) -> bool:
    """Check if a file should be protected from deletion."""
    return file_path.name in PROTECTED_FILES

def is_protected_directory(dir_path: Path) -> bool:
    """Check if a directory should be protected from deletion."""
    # Check exact matches and subdirectories of protected dirs
    relative_path = dir_path.relative_to(PROJECT_ROOT)
    path_parts = relative_path.parts

    for protected_dir in PROTECTED_DIRECTORIES:
        if relative_path == Path(protected_dir) or str(relative_path).startswith(protected_dir + '/'):
            return True

    return False

def matches_cleanup_pattern(file_path: Path) -> bool:
    """Check if a file matches any cleanup pattern."""
    filename = file_path.name

    # Check exact filename matches
    if filename in CLEANUP_PATTERNS:
        return True

    # Check wildcard patterns
    for pattern in CLEANUP_PATTERNS:
        if '*' in pattern:
            import fnmatch
            if fnmatch.fnmatch(filename, pattern):
                return True

    return False

def find_files_to_cleanup() -> tuple[List[Path], List[Path]]:
    """Find all files and directories that should be cleaned up."""
    files_to_remove = []
    dirs_to_remove = []

    # Find files in root directory matching cleanup patterns
    for item in PROJECT_ROOT.iterdir():
        if item.is_file():
            if not is_protected_file(item) and matches_cleanup_pattern(item):
                files_to_remove.append(item)
        elif item.is_dir():
            if item.name in CLEANUP_DIRECTORIES and not is_protected_directory(item):
                dirs_to_remove.append(item)

    # Find log and temp files recursively (excluding node_modules and protected dirs)
    for pattern in ['*.log', '*.tmp', '*.temp', '*.cache']:
        for file_path in PROJECT_ROOT.rglob(pattern):
            # Skip if in node_modules or protected directory
            if 'node_modules' in file_path.parts:
                continue
            if any(is_protected_directory(file_path.parent / part) for part in file_path.parts):
                continue
            if file_path not in files_to_remove:
                files_to_remove.append(file_path)

    return files_to_remove, dirs_to_remove

def cleanup_files(dry_run: bool = False, verbose: bool = False) -> tuple[int, int]:
    """
    Perform the cleanup operation.

    Returns:
        tuple: (files_removed_count, dirs_removed_count)
    """
    files_to_remove, dirs_to_remove = find_files_to_cleanup()

    files_count = 0
    dirs_count = 0

    if verbose or dry_run:
        print(f"🔍 Found {len(files_to_remove)} files and {len(dirs_to_remove)} directories to clean up")
        print()

    # Remove files
    for file_path in files_to_remove:
        try:
            if verbose or dry_run:
                print(f"📄 {'[DRY RUN] Would remove' if dry_run else 'Removing'} file: {file_path.relative_to(PROJECT_ROOT)}")

            if not dry_run:
                file_path.unlink()
            files_count += 1

        except Exception as e:
            print(f"❌ Error removing file {file_path}: {e}")

    # Remove directories
    for dir_path in dirs_to_remove:
        try:
            if verbose or dry_run:
                print(f"📁 {'[DRY RUN] Would remove' if dry_run else 'Removing'} directory: {dir_path.relative_to(PROJECT_ROOT)}")

            if not dry_run:
                shutil.rmtree(dir_path)
            dirs_count += 1

        except Exception as e:
            print(f"❌ Error removing directory {dir_path}: {e}")

    return files_count, dirs_count

def main():
    """Main script execution."""
    parser = argparse.ArgumentParser(
        description="Clean up cosmos-sidetalk development files",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python dev-cleanup.py                    # Clean up files
  python dev-cleanup.py --dry-run          # Preview what would be cleaned
  python dev-cleanup.py --verbose          # Show detailed output
  python dev-cleanup.py --dry-run --verbose # Preview with details
        """
    )
    parser.add_argument('--dry-run', action='store_true',
                       help='Show what would be deleted without actually deleting')
    parser.add_argument('--verbose', '-v', action='store_true',
                       help='Show detailed output of operations')

    args = parser.parse_args()

    print("🧹 Cosmos SideTalk - Development Cleanup Script")
    print("=" * 50)
    print()

    if args.dry_run:
        print("🔍 DRY RUN MODE - No files will be actually deleted")
        print()

    # Verify we're in the right directory
    if not (PROJECT_ROOT / 'package.json').exists():
        print("❌ Error: This doesn't appear to be a React Native project directory")
        print(f"   Current directory: {PROJECT_ROOT}")
        print("   Make sure you're running this script from the cosmos-sidetalk root directory")
        sys.exit(1)

    # Show protected files info
    if args.verbose:
        print("🛡️ Protected files (never deleted):")
        for file in sorted(PROTECTED_FILES):
            print(f"   • {file}")
        print()

        print("🛡️ Protected directories (never deleted):")
        for dir_name in sorted(PROTECTED_DIRECTORIES):
            print(f"   • {dir_name}")
        print()

    try:
        files_count, dirs_count = cleanup_files(dry_run=args.dry_run, verbose=args.verbose)

        print()
        if args.dry_run:
            print(f"📊 DRY RUN SUMMARY:")
            print(f"   • Would remove {files_count} files")
            print(f"   • Would remove {dirs_count} directories")
            print()
            print("To actually perform cleanup, run without --dry-run flag")
        else:
            print(f"✅ CLEANUP COMPLETED:")
            print(f"   • Removed {files_count} files")
            print(f"   • Removed {dirs_count} directories")
            print()
            print("🎯 Project cleaned! cosmos-gateway handles all backend documentation.")

    except KeyboardInterrupt:
        print("\n⚠️  Cleanup interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Error during cleanup: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()