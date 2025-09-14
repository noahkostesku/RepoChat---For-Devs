const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

// Files and directories to include in the extension
const filesToInclude = [
  'dist/',
  'icons/'
];

// Files to exclude
const filesToExclude = [
  'node_modules/',
  '.git/',
  '.gitignore',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'tsconfig.node.json',
  'vite.config.ts',
  'tailwind.config.js',
  'postcss.config.js',
  'playwright.config.ts',
  'test-*.js',
  'tests/',
  '*.test.ts',
  '*.test.tsx',
  'README.md',
  'index.html',
  'package-extension.js'
];

function shouldIncludeFile(filePath) {
  // Check if file should be excluded
  for (const exclude of filesToExclude) {
    if (filePath.includes(exclude)) {
      return false;
    }
  }
  
  // Check if file should be included
  for (const include of filesToInclude) {
    if (filePath.startsWith(include) || filePath === include) {
      return true;
    }
  }
  
  return false;
}

function addDirectoryToArchive(archive, dirPath, basePath = '') {
  const items = fs.readdirSync(dirPath);
  
  for (const item of items) {
    const fullPath = path.join(dirPath, item);
    const relativePath = path.join(basePath, item);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      addDirectoryToArchive(archive, fullPath, relativePath);
    } else if (stat.isFile() && shouldIncludeFile(relativePath)) {
      archive.file(fullPath, { name: relativePath });
      console.log(`Added: ${relativePath}`);
    }
  }
}

function createExtensionPackage() {
  const output = fs.createWriteStream('RepoChat-Extension.zip');
  const archive = archiver('zip', {
    zlib: { level: 9 } // Sets the compression level
  });

  output.on('close', function() {
    console.log('✅ Extension packaged successfully!');
    console.log(`📦 Total size: ${(archive.pointer() / 1024 / 1024).toFixed(2)} MB`);
    console.log('📁 File: RepoChat-Extension.zip');
  });

  archive.on('error', function(err) {
    throw err;
  });

  archive.pipe(output);

  // Add the entire dist directory
  if (fs.existsSync('dist')) {
    archive.directory('dist/', false);
    console.log('Added: dist/ directory');
  }

  // Add icons directory
  if (fs.existsSync('icons')) {
    addDirectoryToArchive(archive, 'icons');
  }

  archive.finalize();
}

// Check if archiver is installed
try {
  require.resolve('archiver');
  createExtensionPackage();
} catch (e) {
  console.log('❌ Error: archiver package not found');
  console.log('📦 Install it with: npm install archiver');
  console.log('💡 Or install all dependencies with: npm install');
} 