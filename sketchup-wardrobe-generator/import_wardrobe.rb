# encoding: UTF-8
require 'sketchup.rb'
require 'json'

module RadiusWardrobe
  COLORS = {
    'ivory' => [235, 229, 213], 'oak' => [184, 137, 91],
    'base' => [132, 120, 101], 'brass' => [156, 105, 53]
  }.freeze

  def self.mm(value)
    raise ArgumentError, 'Invalid dimension' unless value.is_a?(Numeric) && value.abs <= 5000
    value.mm
  end

  def self.build(parent, part)
    outline = part.fetch('xy')
    raise ArgumentError, 'Invalid polygon' unless outline.is_a?(Array) && (3..96).cover?(outline.size)
    z = mm(part.fetch('z'))
    height = mm(part.fetch('height'))
    raise ArgumentError, 'Invalid height' unless height > 0
    points = outline.map do |xy|
      raise ArgumentError, 'Invalid vertex' unless xy.is_a?(Array) && xy.size == 2
      Geom::Point3d.new(mm(xy[0]), mm(xy[1]), z)
    end
    group = parent.entities.add_group
    group.name = part.fetch('name').to_s[0, 80]
    face = group.entities.add_face(points)
    raise ArgumentError, 'Cannot build face' unless face && face.valid?
    face.reverse! if face.normal.z < 0
    face.pushpull(height)
    group.material = Sketchup::Color.new(*COLORS.fetch(part.fetch('finish')))
  end

  def self.import
    model = Sketchup.active_model
    return UI.messagebox('请先退出群组或组件编辑。') if model.active_path
    path = UI.openpanel('选择生成的 wardrobe.json', nil, '*.json')
    return unless path
    raise ArgumentError, 'File too large' if File.size(path) > 512_000
    data = JSON.parse(File.read(path, encoding: 'UTF-8'))
    unless data['schema'] == 'wardrobe-1' && data['unit'] == 'mm'
      raise ArgumentError, 'Unsupported schema or unit'
    end
    parts = data.fetch('parts')
    raise ArgumentError, 'Invalid parts' unless parts.is_a?(Array) && (1..64).cover?(parts.size)
    started = model.start_operation('导入圆弧衣柜', true)
    root = model.entities.add_group
    root.name = '圆弧衣柜'
    parts.each { |part| build(root, part) }
    model.commit_operation
    started = false
  rescue StandardError => e
    model.abort_operation if started
    UI.messagebox("无法导入衣柜\n#{e.message}")
  end

  unless file_loaded?(__FILE__)
    UI.menu('Plugins').add_item('导入圆弧衣柜…') { RadiusWardrobe.import }
    file_loaded(__FILE__)
  end
end
