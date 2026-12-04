/*global module:false, process:false*/
module.exports = function(grunt) {

  // Project configuration.
  grunt.initConfig({
    pkg: grunt.file.readJSON('package.json'),
    concat: {
      options: {
        stripBanners: true,
         banner: '/*! <%= pkg.title || pkg.name %> - v<%= pkg.version %> - ' +
          '<%= grunt.template.today("yyyy-mm-dd") %>\n' +
          '<%= pkg.homepage ? "* " + pkg.homepage + "\\n" : "" %>' +
          '* Copyright (c) <%= grunt.template.today("yyyy") %> <%= pkg.author.name %>;' +
          ' Licensed <%= pkg.license %> */\n'
      },
      dist: {
        src: 'src/<%= pkg.name %>.js',
        dest: 'dist/<%= pkg.name %>.js'
      }
    },
    jshint: {
      files: ['Gruntfile.js', 'src/**/*.js', 'test/**/*.js'],
      options: {
        curly: true,
        eqeqeq: false,
        immed: true,
        latedef: true,
        newcap: true,
        noarg: true,
        sub: true,
        undef: true,
        boss: true,
        eqnull: true,
        browser: true,
        globals: {
          jQuery: true,
          define: true,
          module: true,
          require: true,
          exports: true,
          jest: true,
          describe: true,
          test: true,
          expect: true,
          beforeEach: true,
          afterEach: true
        }
      },
    },
    uglify: {
      options: {
        banner: '/*! <%= pkg.title %> <%= grunt.template.today("yyyy-mm-dd") %> */\n'
      },
      build: {
        src: 'src/<%= pkg.name %>.js',
        dest: 'dist/<%= pkg.name %>.min.js'
      }
    }
  });

  grunt.loadNpmTasks('grunt-contrib-uglify');
  grunt.loadNpmTasks('grunt-contrib-jshint');
  grunt.loadNpmTasks('grunt-contrib-concat');

  // Run the Jest tests.
  grunt.registerTask('jest', 'Run the Jest tests.', function() {
    var done = this.async();
    grunt.util.spawn({
      cmd: process.execPath,
      args: [require.resolve('jest/bin/jest')],
      opts: { stdio: 'inherit' }
    }, function(error) {
      done(!error);
    });
  });

  // Default task.
  grunt.registerTask('default', ['jshint', 'jest', 'concat', 'uglify']);

  // Travis CI task.
  grunt.registerTask('travis', ['jshint', 'jest']);

};
