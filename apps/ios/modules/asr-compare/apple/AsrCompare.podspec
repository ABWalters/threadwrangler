Pod::Spec.new do |s|
  s.name           = 'AsrCompare'
  s.version        = '0.1.0'
  s.summary        = 'Compares TinyASR with on-device speech recognition from Apple.'
  s.author         = 'Threadwrangler'
  s.homepage       = 'https://github.com/dkaraush/tinyasr'
  s.license        = 'MIT'
  s.platforms      = { :ios => '16.4' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.swift_version  = '5.9'

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'AVFoundation', 'Speech'

  # vendor/ is made by ../fetch.sh. The C header is public so that Swift sees it.
  s.source_files = '*.swift', 'vendor/include/*.h'
  s.public_header_files = 'vendor/include/*.h'
  s.vendored_frameworks = 'vendor/TinyAsr.xcframework'
  s.resource_bundles = { 'AsrModels' => ['vendor/models/*'] }
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
